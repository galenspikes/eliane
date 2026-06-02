const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { OfflineAudioContext } = require("web-audio-engine");
const WavDecoder = require("wav-decoder");
const { createNodeConstructors } = require("./node-constructors");
const { createAudioHelpers } = require("../shared/audio-helpers");
const { registerCoreUtilities } = require("../shared/core-utilities");
const { loadFunctions } = require("../shared/load-shared");

async function loadSampleBanks(context, repoRoot) {
    const sampleIndexPath = path.join(repoRoot, "samples", "samples.json");
    const parsed = JSON.parse(fs.readFileSync(sampleIndexPath, "utf8"));
    const banks = [];

    for (const bankUrls of parsed.urls) {
        const bank = [];
        for (const relPath of bankUrls) {
            const filePath = path.join(repoRoot, "samples", relPath);
            const binary = fs.readFileSync(filePath);
            // eslint-disable-next-line no-await-in-loop
            const decoded = await WavDecoder.decode(binary);
            const audioBuffer = context.createBuffer(decoded.channelData.length, decoded.channelData[0].length, decoded.sampleRate);
            decoded.channelData.forEach((channelData, channel) => {
                audioBuffer.getChannelData(channel).set(channelData);
            });
            bank.push(audioBuffer);
        }
        banks.push(bank);
    }
    return banks;
}

function estimateEventDurationSeconds(event, sampleBanks) {
    const args = event.args || {};
    const bpmUnitSeconds = event.bpm / 1000;
    const adsr = ((args.attack || 0) + (args.sustain || 0) + (args.release || 0)) * bpmUnitSeconds;
    const duration = (args.duration || 0) * bpmUnitSeconds;
    const slide = (args.slidetime || 0) * bpmUnitSeconds;
    const modEnvelope = ((args.modattack || 0) + (args.modsustain || 0) + (args.modrelease || 0)) * bpmUnitSeconds;
    const delayTail = (args.delaytime || 0) * bpmUnitSeconds * 4;

    if (event.functionName === "playSample") {
        const bank = args.bank || 0;
        const sample = args.sample || 0;
        const rate = Math.abs(args.rate || 1) || 1;
        const sampleDuration = sampleBanks[bank] && sampleBanks[bank][sample] ? sampleBanks[bank][sample].duration / rate : 0;
        return Math.max(sampleDuration, adsr, duration, modEnvelope) + delayTail;
    }

    if (event.functionName === "loopSample" || event.functionName === "loopSampleLfo") {
        return Math.max(duration, adsr) + delayTail;
    }

    if (event.functionName === "slideSample") {
        return Math.max(slide, adsr) + delayTail;
    }

    if (event.functionName === "simpleSequence") {
        const amount = Math.max(1, Math.floor(args.amount || 1));
        const waitStep = (args.wait || 0) * bpmUnitSeconds;
        return amount * waitStep + adsr + delayTail;
    }

    return Math.max(adsr, duration, modEnvelope, 0.05) + delayTail;
}

async function createFunctionsRegistry(context, sampleBanks) {
    const variables = { random: 0 };
    const utilities = [];
    const analyserLeft = context.createGain();
    const analyserRight = context.createGain();
    const constructors = createNodeConstructors(context);
    const helpers = createAudioHelpers({ context, constructors });
    registerCoreUtilities({ variables, utilities });

    const runtime = vm.createContext({
        context,
        analyserLeft,
        analyserRight,
        pulseToSeconds: helpers.pulseToSeconds,
        createOSC: helpers.createOSC,
        createEnvelope: helpers.createEnvelope,
        generateWhiteNoise: helpers.generateWhiteNoise,
        ringMod: helpers.ringMod,
        setPan: helpers.setPan,
        nextFunction: () => {},
        utilities,
        variables,
        samples: sampleBanks,
        functions: null,
        console,
        DelayNode: constructors.DelayNode,
        GainNode: constructors.GainNode,
        BiquadFilterNode: constructors.BiquadFilterNode,
        OscillatorNode: constructors.OscillatorNode,
        StereoPannerNode: constructors.StereoPannerNode
    });

    loadFunctions(runtime);
    return runtime.functions;
}

async function renderOfflineSequence(sequence, options = {}) {
    const sampleRate = options.sampleRate || 48000;
    const channels = options.channels || 2;
    const repoRoot = options.repoRoot || path.join(__dirname, "..", "..");

    const prepContext = new OfflineAudioContext(channels, sampleRate, sampleRate);
    const sampleBanks = await loadSampleBanks(prepContext, repoRoot);

    let cursorMs = 0;
    const planned = sequence.map((event) => {
        cursorMs += event.wait;
        return {
            ...event,
            startsAtSeconds: cursorMs / 1000
        };
    });

    const estimateEnd = planned.reduce((max, event) => {
        const duration = estimateEventDurationSeconds(event, sampleBanks);
        return Math.max(max, event.startsAtSeconds + duration);
    }, 0);

    const tailSeconds = options.tailSeconds == null ? 2 : options.tailSeconds;
    const renderSeconds = Math.max(estimateEnd + tailSeconds, 1);
    const length = Math.ceil(renderSeconds * sampleRate);
    const context = new OfflineAudioContext(channels, length, sampleRate);
    const banks = await loadSampleBanks(context, repoRoot);
    const functionsRegistry = await createFunctionsRegistry(context, banks);

    const uniqueTimes = Array.from(
        new Set(planned.map((event) => Number(event.startsAtSeconds.toFixed(6))).filter((time) => time > 0 && time < renderSeconds))
    ).sort((a, b) => a - b);

    const dispatchAt = new Map();
    for (const event of planned) {
        const key = Number(event.startsAtSeconds.toFixed(6));
        if (!dispatchAt.has(key)) {
            dispatchAt.set(key, []);
        }
        dispatchAt.get(key).push(event);
    }

    uniqueTimes.forEach((time) => {
        context.suspend(time).then(() => {
            const items = dispatchAt.get(Number(time.toFixed(6))) || [];
            items.forEach((event) => {
                const fn = functionsRegistry[event.functionName];
                if (!fn) {
                    throw new Error(`'${event.functionName}' is not a registered function.`);
                }
                fn(null, event.args, event.bpm);
            });
            context.resume();
        });
    });

    const zeroStartEvents = dispatchAt.get(0) || [];
    zeroStartEvents.forEach((event) => {
        const fn = functionsRegistry[event.functionName];
        if (!fn) {
            throw new Error(`'${event.functionName}' is not a registered function.`);
        }
        fn(null, event.args, event.bpm);
    });

    const rendered = await context.startRendering();
    return {
        rendered,
        sampleRate,
        channels
    };
}

module.exports = {
    renderOfflineSequence
};

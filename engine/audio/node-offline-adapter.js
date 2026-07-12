const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { OfflineAudioContext } = require("web-audio-engine");
const WavDecoder = require("wav-decoder");
const { createNodeConstructors } = require("./node-constructors");
const { createAudioHelpers } = require("../shared/audio-helpers");
const { registerCoreUtilities } = require("../shared/core-utilities");
const { loadFunctions } = require("../shared/load-shared");
const { planOfflineRender } = require("../shared/render-plan");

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
        createSpace: helpers.createSpace,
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
        StereoPannerNode: constructors.StereoPannerNode,
        WaveShaperNode: constructors.WaveShaperNode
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

    const { planned, renderSeconds } = planOfflineRender(sequence, sampleBanks, { tailSeconds: options.tailSeconds });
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

    // web-audio-engine's OfflineAudioContext only tolerates one PENDING suspend
    // at a time (calling suspend() again before the first has been reached
    // throws "cannot schedule more than one suspend"), unlike real browsers,
    // which allow arming several ahead of time. So suspends are chained: the
    // next one is only armed from inside the previous one's resolved callback.
    function armNextSuspend(index) {
        if (index >= uniqueTimes.length) {
            return;
        }
        const time = uniqueTimes[index];
        context.suspend(time).then(() => {
            const items = dispatchAt.get(Number(time.toFixed(6))) || [];
            items.forEach((event) => {
                const fn = functionsRegistry[event.functionName];
                if (!fn) {
                    throw new Error(`'${event.functionName}' is not a registered function.`);
                }
                fn(null, event.args, event.bpm);
            });
            armNextSuspend(index + 1);//arm the next one before resuming past this point
            context.resume();
        });
    }
    armNextSuspend(0);

    const zeroStartEvents = dispatchAt.get(0) || [];
    zeroStartEvents.forEach((event) => {
        const fn = functionsRegistry[event.functionName];
        if (!fn) {
            throw new Error(`'${event.functionName}' is not a registered function.`);
        }
        fn(null, event.args, event.bpm);
    });

    const rendered = await context.startRendering();
    assertFiniteRender(rendered);
    return {
        rendered,
        sampleRate,
        channels
    };
}

// the_room's reverb is built from feedback delay loops; under unusually loud
// or dense passages they can still drive samples to non-finite values even
// with a conservative feedback gain (a known, only partially mitigated
// limitation — see createSpace in engine/shared/audio-helpers.js). The Node
// backend surfaces this as literal NaN/Infinity; the WAV encoder would
// otherwise silently zero/clamp that corruption into a plausible-looking but
// wrong file, so this checks and fails loudly instead — a silent wrong render
// is worse than a clear error.
function assertFiniteRender(rendered) {
    for (let channel = 0; channel < rendered.numberOfChannels; channel++) {
        const data = rendered.getChannelData(channel);
        for (let i = 0; i < data.length; i++) {
            if (!Number.isFinite(data[i])) {
                throw new Error(
                    "the Node renderer produced non-finite audio output, likely from a long the_room " +
                        "reverb (a known web-audio-engine limitation on continuous renders past roughly " +
                        "30-40 seconds) — render this piece from the browser's render button instead, " +
                        "which does not have this limitation."
                );
            }
        }
    }
}

module.exports = {
    renderOfflineSequence,
    assertFiniteRender
};

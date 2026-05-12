const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { OfflineAudioContext } = require("web-audio-engine");
const WavDecoder = require("wav-decoder");

function createNodeConstructors(context) {
    function OscillatorNode(ctx, opts = {}) {
        const node = ctx.createOscillator();
        if (opts.type) node.type = opts.type;
        if (opts.frequency != null) node.frequency.value = opts.frequency;
        return node;
    }

    function GainNode(ctx, opts = {}) {
        const node = ctx.createGain();
        if (opts.gain != null) node.gain.value = opts.gain;
        return node;
    }

    function BiquadFilterNode(ctx, opts = {}) {
        const node = ctx.createBiquadFilter();
        if (opts.type) node.type = opts.type;
        if (opts.frequency != null) node.frequency.value = opts.frequency;
        if (opts.Q != null) node.Q.value = opts.Q;
        return node;
    }

    function DelayNode(ctx, opts = {}) {
        const max = opts.maxDelayTime != null ? opts.maxDelayTime : 1;
        const node = ctx.createDelay(max);
        return node;
    }

    // web-audio-engine has no stereo panner node, fallback to passthrough gain.
    function StereoPannerNode(ctx) {
        return ctx.createGain();
    }

    return {
        OscillatorNode,
        GainNode,
        BiquadFilterNode,
        DelayNode,
        StereoPannerNode
    };
}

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

function createHelpers(context, analyserLeft, analyserRight, variables, utilities, constructors) {
    function pulseToSeconds(value, bpm) {
        return (value * bpm) / 1000;
    }

    function createOSC(frequency, type) {
        return new constructors.OscillatorNode(context, { type, frequency });
    }

    function createEnvelope(amplitude, attack, sustain, release, bpm) {
        const envelope = new constructors.GainNode(context);
        // replaced with constructor compatibility
        envelope.gain.cancelScheduledValues(context.currentTime);
        envelope.gain.setValueAtTime(0, context.currentTime);
        envelope.gain.linearRampToValueAtTime(amplitude, context.currentTime + pulseToSeconds(attack, bpm));
        envelope.gain.linearRampToValueAtTime(
            amplitude,
            context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm)
        );
        envelope.gain.exponentialRampToValueAtTime(
            0.0001,
            context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm) + pulseToSeconds(release, bpm)
        );
        envelope.gain.linearRampToValueAtTime(
            0,
            context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm) + pulseToSeconds(release, bpm) + 0.01
        );
        return envelope;
    }

    function generateWhiteNoise(duration) {
        const bufferSize = context.sampleRate * duration;
        const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    function ringMod(wave, frequency, duration) {
        const ringModulator = new constructors.GainNode(context);
        const waves = ["sine", "triangle", "square", "sawtooth"];
        const modulator = createOSC(frequency, waves[wave]);
        modulator.connect(ringModulator.gain);
        modulator.start(context.currentTime);
        modulator.stop(context.currentTime + duration);
        return ringModulator;
    }

    function setPan(pan) {
        return new constructors.StereoPannerNode(context, { pan });
    }

    function aZRotate({ min = 0, max = 10, integer = 1 }) {
        if (min > max) {
            throw new Error("invalid values for 'a_z_rotate', 'max' MUST be greater than 'min'");
        }
        if (integer < 0 || integer > 1 || integer - parseInt(integer) > 0) {
            throw new Error("invalid 'integer' value for 'a_z_rotate', allowed values -> 0 (no) or 1 (yes)");
        }
        if (integer) {
            variables.random = Math.floor(Math.random() * (max - min + 1)) + min;
            return variables.random;
        }
        const n = Math.random() * (max - min) + min;
        variables.random = Math.random() > 0.9 ? max : n;
        return variables.random;
    }

    utilities.push({ name: "a_z_rotate", function: aZRotate });

    return {
        pulseToSeconds,
        createOSC,
        createEnvelope,
        generateWhiteNoise,
        ringMod,
        setPan,
        analyserLeft,
        analyserRight
    };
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
    const helpers = createHelpers(context, analyserLeft, analyserRight, variables, utilities, constructors);

    const runtime = vm.createContext({
        context,
        analyserLeft: helpers.analyserLeft,
        analyserRight: helpers.analyserRight,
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

    const sourcePath = path.join(__dirname, "..", "..", "js", "functions_register.js");
    const source = fs.readFileSync(sourcePath, "utf8");
    vm.runInContext(source, runtime, { filename: sourcePath });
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

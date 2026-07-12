const test = require("node:test");
const assert = require("node:assert/strict");
const { createAudioHelpers } = require("../engine/shared/audio-helpers");

// minimal stubs — enough to exercise the helper logic without a real audio backend
function makeParam() {
    const calls = [];
    const param = { value: 0 };
    for (const name of ["cancelScheduledValues", "setValueAtTime", "linearRampToValueAtTime", "exponentialRampToValueAtTime"]) {
        param[name] = (...args) => calls.push([name, ...args]);
    }
    param.calls = calls;
    return param;
}

function makeContext() {
    return {
        currentTime: 0,
        sampleRate: 1000,
        createBuffer(channels, length, sampleRate) {
            const data = new Float32Array(length);
            return { sampleRate, length, getChannelData: () => data };
        }
    };
}

const constructors = {
    OscillatorNode: function (ctx, opts = {}) {
        return { ctx, type: opts.type, frequency: { value: opts.frequency }, connect() {}, start() {}, stop() {} };
    },
    GainNode: function (ctx, opts = {}) {
        const gain = makeParam();
        if (opts.gain != null) {
            gain.value = opts.gain;
        }
        return { gain, connect() {} };
    },
    StereoPannerNode: function (ctx, opts = {}) {
        return { pan: { value: opts.pan } };
    },
    DelayNode: function () {
        return { delayTime: makeParam(), connect() {} };
    },
    BiquadFilterNode: function (ctx, opts = {}) {
        return { type: opts.type, frequency: makeParam(), connect() {} };
    }
};

test("pulseToSeconds converts pulses to seconds via bpm", () => {
    const { pulseToSeconds } = createAudioHelpers({ context: makeContext(), constructors });
    assert.equal(pulseToSeconds(2, 1000), 2);
    assert.equal(pulseToSeconds(0.5, 500), 0.25);
});

test("createOSC passes through frequency and waveform type", () => {
    const { createOSC } = createAudioHelpers({ context: makeContext(), constructors });
    const osc = createOSC(440, "sawtooth");
    assert.equal(osc.type, "sawtooth");
    assert.equal(osc.frequency.value, 440);
});

test("createEnvelope schedules an ADSR ramp on a gain node", () => {
    const { createEnvelope } = createAudioHelpers({ context: makeContext(), constructors });
    const env = createEnvelope(0.5, 0, 1, 1, 1000);
    const scheduled = env.gain.calls.map((c) => c[0]);
    assert.ok(scheduled.includes("setValueAtTime"));
    assert.ok(scheduled.includes("linearRampToValueAtTime"));
    assert.ok(scheduled.includes("exponentialRampToValueAtTime"));
});

test("generateWhiteNoise fills a buffer with non-zero samples", () => {
    const { generateWhiteNoise } = createAudioHelpers({ context: makeContext(), constructors });
    const buffer = generateWhiteNoise(0.01);
    const data = buffer.getChannelData(0);
    assert.equal(data.length, 10); // sampleRate(1000) * duration(0.01)
    assert.ok(data.some((v) => v !== 0));
});

test("setPan builds a stereo panner at the requested position", () => {
    const { setPan } = createAudioHelpers({ context: makeContext(), constructors });
    assert.equal(setPan(-1).pan.value, -1);
});

test("createSpace returns an input/output pair with a size-derived tail", () => {
    const { createSpace } = createAudioHelpers({ context: makeContext(), constructors });
    const space = createSpace(0.6, 0.3, 0.5);
    assert.ok(typeof space.input.connect === "function");
    assert.ok(typeof space.output.connect === "function");
    assert.equal(space.tailSeconds, 0.5 + 0.6 * 7); // must track render-plan.js's roomTailSeconds
});

test("createSpace splits dry/wet by mix", () => {
    const { createSpace } = createAudioHelpers({ context: makeContext(), constructors });
    // the dry leg is built as a GainNode with gain (1 - mix); with the stub
    // GainNode capturing its initial value, mix: 0.25 should leave 0.75 dry
    const originalGainNode = constructors.GainNode;
    const dryGains = [];
    constructors.GainNode = function (ctx, opts = {}) {
        const node = originalGainNode(ctx, opts);
        dryGains.push(opts.gain);
        return node;
    };
    createSpace(0.5, 0.25, 0.5);
    constructors.GainNode = originalGainNode;
    assert.ok(dryGains.includes(0.75), `expected a dry gain of 0.75 among ${JSON.stringify(dryGains)}`);
    assert.ok(dryGains.includes(0.25), `expected a wet gain of 0.25 among ${JSON.stringify(dryGains)}`);
});

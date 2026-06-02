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
    GainNode: function () {
        return { gain: makeParam(), connect() {} };
    },
    StereoPannerNode: function (ctx, opts = {}) {
        return { pan: { value: opts.pan } };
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

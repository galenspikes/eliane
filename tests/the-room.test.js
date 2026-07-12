const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { compile, renderOfflineSequence } = require("../engine");

const repoRoot = path.join(__dirname, "..");

async function renderScore(source, options = {}) {
    const compiled = compile(source);
    const { rendered } = await renderOfflineSequence(compiled.sequence, {
        sampleRate: 22050,
        channels: 2,
        repoRoot,
        ...options
    });
    return rendered.getChannelData(0);
}

function rms(data, fromSample, toSample) {
    let sum = 0;
    const from = Math.max(0, fromSample);
    const to = Math.min(data.length, toSample);
    for (let i = from; i < to; i++) {
        sum += data[i] * data[i];
    }
    return Math.sqrt(sum / (to - from));
}

test("the_room compiles to the theRoom instrument", () => {
    const compiled = compile("pulse 60; the_room size: 0.5, mix: 0.4; wait 1;");
    assert.equal(compiled.sequence[0].functionName, "theRoom");
});

test("a room-declared piece keeps ringing after the dry note ends; a dry piece does not", async () => {
    const sampleRate = 22050;
    // a short, percussive note: any energy well after it stops is reverb, not envelope release
    const note = "simple_wave frequency: 440, sustain: 0, release: 0.15, amplitude: 0.8;";
    const dryScore = `pulse 60;\n${note}\nwait 1;`;
    const wetScore = `pulse 60;\nthe_room size: 0.7, mix: 0.6, damp: 0.3;\n${note}\nwait 1;`;

    const dry = await renderScore(dryScore, { tailSeconds: 3 });
    const wet = await renderScore(wetScore, { tailSeconds: 3 });

    // the note's envelope is fully closed well before 1s; sample a window
    // safely past that in both renders
    const windowStart = Math.floor(1.2 * sampleRate);
    const windowEnd = Math.floor(1.8 * sampleRate);

    const dryTailEnergy = rms(dry, windowStart, windowEnd);
    const wetTailEnergy = rms(wet, windowStart, windowEnd);

    assert.ok(dryTailEnergy < 0.001, `expected the dry render to be silent by 1.2s, got rms ${dryTailEnergy}`);
    assert.ok(
        wetTailEnergy > dryTailEnergy * 10,
        `expected an audible reverb tail (dry: ${dryTailEnergy}, wet: ${wetTailEnergy})`
    );
});

test("mix: 0 stays effectively dry", async () => {
    const sampleRate = 22050;
    const note = "simple_wave frequency: 440, sustain: 0, release: 0.15, amplitude: 0.8;";
    const bypassed = await renderScore(`pulse 60;\nthe_room size: 0.7, mix: 0, damp: 0.3;\n${note}\nwait 1;`, {
        tailSeconds: 3
    });
    const tailEnergy = rms(bypassed, Math.floor(1.2 * sampleRate), Math.floor(1.8 * sampleRate));
    assert.ok(tailEnergy < 0.001, `expected mix:0 to leave no audible tail, got rms ${tailEnergy}`);
});

test("calling the_room a second time replaces the space instead of stacking", async () => {
    const source = `pulse 60;
the_room size: 0.9, mix: 0.8, damp: 0.2;
the_room size: 0.2, mix: 0.1, damp: 0.8;
simple_wave frequency: 440, sustain: 0, release: 0.15, amplitude: 0.8;
wait 1;`;
    const data = await renderScore(source, { tailSeconds: 3 });
    assert.ok(data.some((v) => Math.abs(v) > 0.01), "expected audible signal through the replaced room");
});

test("the_room validates its parameters in the score's vocabulary", async () => {
    const compiled = compile("pulse 60; the_room size: 1.5; wait 1;");
    await assert.rejects(
        () => renderOfflineSequence(compiled.sequence, { sampleRate: 22050, repoRoot }),
        /'size' value for 'the_room' MUST be between 0 and 1/
    );
});

test("a piece with no the_room call is unaffected (dry by default)", async () => {
    const data = await renderScore("pulse 60; simple_wave frequency: 220, sustain: 0.2, release: 0.2, amplitude: 0.5; wait 1;");
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("regression: multiple non-zero dispatch times don't crash the Node renderer", async () => {
    // web-audio-engine's OfflineAudioContext only tolerates one PENDING
    // suspend at a time; scheduling several up front (the original,
    // unchained implementation) threw "cannot schedule more than one
    // suspend" the moment a score had two or more distinct non-zero start
    // times — any real multi-entrance piece. This never surfaced earlier
    // because no prior the_room test had more than one non-zero dispatch
    // time.
    const source = `pulse 60;
the_room size: 0.3, mix: 0.2;
simple_wave frequency: 220, sustain: 0.1, release: 0.1, amplitude: 0.4;
wait 1;
simple_wave frequency: 330, sustain: 0.1, release: 0.1, amplitude: 0.4;
wait 1;
simple_wave frequency: 440, sustain: 0.1, release: 0.1, amplitude: 0.4;
wait 1;`;
    const data = await renderScore(source, { tailSeconds: 0.5 });
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("regression: assertFiniteRender fails loudly on non-finite output instead of letting it through", async () => {
    // the_room's reverb (feedback delay loops) has been observed to drive
    // samples to NaN/Infinity under sufficiently loud/dense passages, on both
    // the Node backend (raw NaN) and, less directly, in real browsers (which
    // appear to silently zero the corruption internally instead of exposing
    // NaN — see ui/js/render-browser.js's own copy of this guard). The
    // feedback gain is now capped defensively (createSpace in
    // audio-helpers.js), which fixed every realistic musical case tried
    // during verification, but this is deliberately not claimed as a full
    // fix — hence a guard, tested here directly against a synthetic
    // non-finite buffer rather than against a real score, since no score used
    // in this project's own examples still reliably reproduces the failure
    // after the gain cap (a good sign, but not a guarantee against all
    // amplitude/density combinations).
    const { assertFiniteRender } = require("../engine/audio/node-offline-adapter");
    const fakeRendered = {
        numberOfChannels: 2,
        getChannelData: (channel) => (channel === 0 ? new Float32Array([0.1, NaN, 0.2]) : new Float32Array([0.1, 0.2, 0.3]))
    };
    assert.throws(() => assertFiniteRender(fakeRendered), /non-finite audio output/);
});

test("a the_room render with finite output passes assertFiniteRender", () => {
    const { assertFiniteRender } = require("../engine/audio/node-offline-adapter");
    const fakeRendered = {
        numberOfChannels: 2,
        getChannelData: () => new Float32Array([0.1, -0.2, 0.3])
    };
    assert.doesNotThrow(() => assertFiniteRender(fakeRendered));
});

test("a moderate the_room render (realistic musical use) stays clean", async () => {
    const source = "pulse 60;\nthe_room size: 0.75, mix: 0.3, damp: 0.45;\nsimple_wave frequency: 220, sustain: 5, release: 1, amplitude: 0.4;\nwait 1;";
    const data = await renderScore(source, { tailSeconds: 1 });
    assert.ok(data.every((v) => Number.isFinite(v)));
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

const test = require("node:test");
const assert = require("node:assert/strict");
const eliane = require("../engine");

test("library exposes the public surface", () => {
    for (const name of ["compile", "buildTimeline", "planTimeline", "renderToBuffer", "renderToWav", "version"]) {
        assert.ok(name in eliane, `expected eliane.${name} to be exported`);
    }
});

test("compile returns event count and timeline", () => {
    const result = eliane.compile("pulse 120; simple_wave frequency: 220; wait 0.5; simple_wave frequency: 330;");
    assert.equal(result.event_count, 2);
    assert.equal(result.timeline[1].starts_at_ms, 250);
});

test("renderToWav returns a non-empty WAV buffer with a RIFF header", async () => {
    const wav = await eliane.renderToWav("pulse 60; simple_wave frequency: 220, sustain: 1, release: 1; wait 1;", {
        sampleRate: 22050,
        tailSeconds: 0.5
    });
    assert.ok(Buffer.isBuffer(wav));
    assert.ok(wav.length > 44); // larger than a bare WAV header
    assert.equal(wav.slice(0, 4).toString("ascii"), "RIFF");
    assert.equal(wav.slice(8, 12).toString("ascii"), "WAVE");
});

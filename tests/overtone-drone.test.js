const test = require("node:test");
const assert = require("node:assert/strict");
const { compile, renderOfflineSequence } = require("../engine");
const path = require("node:path");

test("overtone_drone compiles to the overtoneDrone instrument", () => {
    const result = compile("pulse 60; overtone_drone frequency: 55, sustain: 2, release: 1; wait 3;");
    assert.equal(result.event_count, 1);
    assert.equal(result.sequence[0].functionName, "overtoneDrone");
});

test("overtone_drone renders non-silent stereo audio", async () => {
    const compiled = compile(
        "pulse 60; overtone_drone frequency: 55, partials: 6, detune: 6, sustain: 1, release: 1, amplitude: 0.5; wait 1;"
    );
    const { rendered } = await renderOfflineSequence(compiled.sequence, {
        sampleRate: 22050,
        channels: 2,
        tailSeconds: 0.5,
        repoRoot: path.join(__dirname, "..")
    });
    assert.ok(rendered.length > 0);
    assert.equal(rendered.numberOfChannels, 2);
    const left = rendered.getChannelData(0);
    assert.ok(left.some((v) => Math.abs(v) > 0.000001));
});

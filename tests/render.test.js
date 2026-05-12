const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { compile } = require("../core/compile");
const { renderOfflineSequence } = require("../core/audio/node-offline-adapter");

test("render creates offline audio buffer", async () => {
    const source = `
pulse 60;
simple_wave frequency: 220, sustain: 1, release: 1, amplitude: 0.2;
wait 1;
`;
    const compiled = compile(source);
    const rendered = await renderOfflineSequence(compiled.sequence, {
        sampleRate: 22050,
        channels: 2,
        tailSeconds: 0.5,
        repoRoot: path.join(__dirname, "..")
    });

    assert.ok(rendered.rendered.length > 0);
    assert.equal(rendered.rendered.numberOfChannels, 2);
    const left = rendered.rendered.getChannelData(0);
    const hasSignal = left.some((value) => Math.abs(value) > 0.000001);
    assert.equal(hasSignal, true);
});

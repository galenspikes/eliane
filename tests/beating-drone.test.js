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
    for (let i = fromSample; i < toSample; i++) {
        sum += data[i] * data[i];
    }
    return Math.sqrt(sum / (toSample - fromSample));
}

test("beating_drone renders audible signal", async () => {
    const data = await renderScore("pulse 60; beating_drone frequency: 220, beat: 4, sustain: 1, attack: 0.1, release: 0.1, amplitude: 0.5; wait 1.2;");
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("beat: 0 produces a steady tone (no envelope-rate modulation from beating)", async () => {
    // with beat 0 the pair collapses to a unison; the amplitude envelope over
    // a steady sustain window should stay close to flat
    const data = await renderScore(
        "pulse 60; beating_drone frequency: 220, beat: 0, attack: 0.1, sustain: 1.5, release: 0.1, amplitude: 0.5; wait 1.7;",
        { tailSeconds: 0.3 }
    );
    const sr = 22050;
    const window = Math.floor(sr * 0.02);
    const levels = [];
    for (let s = Math.floor(0.3 * sr); s + window < Math.floor(1.3 * sr); s += window) {
        levels.push(rms(data, s, s + window));
    }
    const mean = levels.reduce((a, b) => a + b, 0) / levels.length;
    const variance = Math.sqrt(levels.reduce((a, b) => a + (b - mean) ** 2, 0) / levels.length) / mean;
    assert.ok(variance < 0.25, `expected a near-flat envelope with beat:0, got a variance of ${variance.toFixed(3)}`);
});

test("a nonzero beat produces audible amplitude modulation (envelope varies far more than beat: 0)", async () => {
    const beatScore =
        "pulse 60; beating_drone frequency: 220, beat: 6, attack: 0.1, sustain: 1.5, release: 0.1, amplitude: 0.5; wait 1.7;";
    const flatScore =
        "pulse 60; beating_drone frequency: 220, beat: 0, attack: 0.1, sustain: 1.5, release: 0.1, amplitude: 0.5; wait 1.7;";
    const beating = await renderScore(beatScore, { tailSeconds: 0.3 });
    const flat = await renderScore(flatScore, { tailSeconds: 0.3 });
    const sr = 22050;
    const window = Math.floor(sr * 0.02);
    function variance(data) {
        const levels = [];
        for (let s = Math.floor(0.3 * sr); s + window < Math.floor(1.3 * sr); s += window) {
            levels.push(rms(data, s, s + window));
        }
        const mean = levels.reduce((a, b) => a + b, 0) / levels.length;
        return Math.sqrt(levels.reduce((a, b) => a + (b - mean) ** 2, 0) / levels.length) / (mean || 1);
    }
    assert.ok(
        variance(beating) > variance(flat) * 2,
        `expected beat:6 to modulate far more than beat:0 (beating: ${variance(beating).toFixed(3)}, flat: ${variance(flat).toFixed(3)})`
    );
});

test("beating_drone validates its parameters in the score's vocabulary", async () => {
    const compiled = compile("pulse 60; beating_drone frequency: 100, beat: 300; wait 1;");
    await assert.rejects(
        () => renderOfflineSequence(compiled.sequence, { sampleRate: 22050, repoRoot }),
        /'beat' value for 'beating_drone' MUST be less than twice 'frequency'/
    );
});

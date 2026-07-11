const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { compile, renderOfflineSequence } = require("../engine");

const repoRoot = path.join(__dirname, "..");

async function renderScore(source) {
    const compiled = compile(source);
    const { rendered } = await renderOfflineSequence(compiled.sequence, {
        sampleRate: 22050,
        channels: 2,
        tailSeconds: 0.3,
        repoRoot
    });
    return rendered.getChannelData(0);
}

// brightness proxy: energy of the first difference relative to signal energy —
// differentiation scales each harmonic by its frequency, so dark and bright
// versions of the same note separate cleanly
function brightness(data) {
    let diffEnergy = 0;
    let energy = 0;
    for (let i = 1; i < data.length; i++) {
        const diff = data[i] - data[i - 1];
        diffEnergy += diff * diff;
        energy += data[i] * data[i];
    }
    return energy > 0 ? diffEnergy / energy : 0;
}

test("odyssey_voice renders audible signal", async () => {
    const data = await renderScore("pulse 60; odyssey_voice frequency: 110, amplitude: 0.5; wait 2;");
    assert.ok(data.some((value) => Math.abs(value) > 0.01));
});

test("the low pass filter actually shapes the spectrum", async () => {
    // same note, closed vs open filter: the open one must cross zero far more often
    const closed = await renderScore(
        "pulse 60; odyssey_voice frequency: 110, cutoff: 200, contour: 0, q: 1, amplitude: 0.5; wait 2;"
    );
    const open = await renderScore(
        "pulse 60; odyssey_voice frequency: 110, cutoff: 8000, contour: 0, q: 1, amplitude: 0.5; wait 2;"
    );
    const closedBrightness = brightness(closed);
    const openBrightness = brightness(open);
    assert.ok(
        openBrightness > closedBrightness * 4,
        `expected open filter to be much brighter (closed: ${closedBrightness.toFixed(5)}, open: ${openBrightness.toFixed(5)})`
    );
});

test("the full panel renders: duophony, s&h, lfo, ring mod, noise, drive, glide", async () => {
    const data = await renderScore(
        `pulse 60;
odyssey_voice frequency: 110, frequencytwo: 165, detune: 12, waveone: 0, wavetwo: 1, mix: 0.5, noise: 0.1, attack: 0.05, decay: 0.2, sustain: 1, sustainlevel: 0.5, release: 0.3, glide: 0.2, glidefrom: 55, cutoff: 900, q: 6, shrate: 12, shdepth: 600, lforate: 5, lfopitch: 15, lfofilter: 200, ringmod: 0.3, drive: 0.5, amplitude: 0.5, delaytime: 0.25, feedback: 0.3;
wait 2;`
    );
    assert.ok(data.some((value) => Math.abs(value) > 0.01));
});

test("odyssey_voice validates in the score's vocabulary", async () => {
    const compiled = compile("pulse 60; odyssey_voice frequency: 110, drive: 3; wait 1;");
    await assert.rejects(
        () => renderOfflineSequence(compiled.sequence, { sampleRate: 22050, tailSeconds: 0.1, repoRoot }),
        /'drive' value for 'odyssey_voice' MUST be between 0 and 1/
    );
});

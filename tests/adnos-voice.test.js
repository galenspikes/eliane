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

// spectral-brightness proxy: energy of the first difference relative to
// signal energy, the same metric odyssey-voice.test.js uses to prove a
// filter has opened or closed
function brightness(data, fromSample, toSample) {
    let diffEnergy = 0;
    let energy = 0;
    for (let i = fromSample + 1; i < toSample; i++) {
        const diff = data[i] - data[i - 1];
        diffEnergy += diff * diff;
        energy += data[i] * data[i];
    }
    return energy > 0 ? diffEnergy / energy : 0;
}

function zeroCrossings(data, fromSample, toSample) {
    let crossings = 0;
    for (let i = fromSample + 1; i < toSample; i++) {
        if ((data[i - 1] < 0 && data[i] >= 0) || (data[i - 1] >= 0 && data[i] < 0)) {
            crossings++;
        }
    }
    return crossings;
}

test("adnos_voice renders audible signal", async () => {
    const data = await renderScore("pulse 60; adnos_voice frequency: 220, sustain: 1, attack: 0.1, release: 0.1, amplitude: 0.5; wait 1.2;");
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("a cutoff journey brightens the voice over the note (measured well inside the sustain, away from the edges)", async () => {
    // wave:1 (triangle) so there's real harmonic content for a filter to reveal.
    // the exponential ramp reaches its target AT journeyEndsAt (attack+sustain =
    // 3.05s here), so "late" must sample right up against that edge to see the
    // filter close to fully open — samples much earlier than that catch it still
    // mid-sweep and understate the effect.
    const score =
        "pulse 60; adnos_voice frequency: 220, wave: 1, cutoff: 100, cutoffto: 10000, q: 1, attack: 0.05, sustain: 3, release: 0.05, amplitude: 0.6, curve: 1; wait 0.1;";
    const data = await renderScore(score, { tailSeconds: 0.5 });
    const sr = 22050;
    const early = brightness(data, Math.floor(0.15 * sr), Math.floor(0.6 * sr));
    const late = brightness(data, Math.floor(2.85 * sr), Math.floor(3.0 * sr));
    assert.ok(late > early * 2, `expected brightness to rise clearly (early: ${early.toFixed(5)}, late: ${late.toFixed(5)})`);
});

test("cutoffto: 0 leaves the filter static (no journey)", async () => {
    // detune: 0 removes the default residual beat between the two oscillators
    // (detune defaults to 4 cents, a deliberate chorused-tone choice) — left at
    // its default, that slow beat lands at a different phase in each sampling
    // window and swings brightness on its own, independent of the filter
    const score =
        "pulse 60; adnos_voice frequency: 220, wave: 1, detune: 0, cutoff: 4000, q: 1, attack: 0.05, sustain: 3, release: 0.05, amplitude: 0.6; wait 0.1;";
    const data = await renderScore(score, { tailSeconds: 0.5 });
    const sr = 22050;
    const early = brightness(data, Math.floor(0.15 * sr), Math.floor(0.6 * sr));
    const late = brightness(data, Math.floor(2.85 * sr), Math.floor(3.0 * sr));
    const ratio = late / early;
    assert.ok(ratio > 0.6 && ratio < 1.6, `expected brightness to stay roughly flat, got ratio ${ratio.toFixed(2)}`);
});

test("a frequency journey shifts the pitch (zero-crossing rate roughly doubles for an octave up)", async () => {
    const score =
        "pulse 60; adnos_voice frequency: 220, frequencyto: 440, cutoff: 9000, attack: 0.05, sustain: 2, release: 0.05, amplitude: 0.6, curve: 1; wait 0.1;";
    const data = await renderScore(score, { tailSeconds: 0.3 });
    const sr = 22050;
    const early = zeroCrossings(data, Math.floor(0.1 * sr), Math.floor(0.4 * sr));
    const late = zeroCrossings(data, Math.floor(1.7 * sr), Math.floor(2.0 * sr));
    const ratio = late / early;
    assert.ok(ratio > 1.5 && ratio < 2.5, `expected roughly a doubling in zero-crossing rate, got ${ratio.toFixed(2)}x`);
});

test("a detune journey audibly diverges from a static detune of the same starting value", async () => {
    // detune's cents value ramps LINEARLY (unlike frequency/cutoff/q, which can
    // ramp exponentially) but the beat rate it produces is a highly nonlinear
    // (roughly exponential) function of cents — so the beat accelerates fast
    // enough that simple time-domain envelope metrics (peak counts, windowed
    // variance) alias once the beat period drops below the measurement window,
    // making "beat rate over time" unreliable to characterize this way. What's
    // robust and cheap to check instead: a journeying detune must render
    // something clearly different from holding detune at its starting value.
    const journeyScore =
        "pulse 60; adnos_voice frequency: 220, detune: 2, detuneto: 200, cutoff: 9000, attack: 0.05, sustain: 3, release: 0.05, amplitude: 0.6; wait 0.1;";
    const staticScore =
        "pulse 60; adnos_voice frequency: 220, detune: 2, cutoff: 9000, attack: 0.05, sustain: 3, release: 0.05, amplitude: 0.6; wait 0.1;";
    const journey = await renderScore(journeyScore, { tailSeconds: 0.5 });
    const held = await renderScore(staticScore, { tailSeconds: 0.5 });
    const sr = 22050;
    function diffRms(fromSample, toSample) {
        let sum = 0;
        for (let i = fromSample; i < toSample; i++) {
            const diff = journey[i] - held[i];
            sum += diff * diff;
        }
        return Math.sqrt(sum / (toSample - fromSample));
    }
    const lateDivergence = diffRms(Math.floor(2.7 * sr), Math.floor(2.9 * sr));
    assert.ok(lateDivergence > 0.1, `expected the journeying and static renders to have clearly diverged by late in the note, got diff rms ${lateDivergence.toFixed(4)}`);
});

test("a pan journey has no effect on the Node renderer's passthrough pan, and doesn't throw", async () => {
    // documented headless parity caveat: pan is a passthrough gain on Node,
    // so panto is silently inert there rather than erroring
    const data = await renderScore(
        "pulse 60; adnos_voice frequency: 220, pan: -1, panto: 1, sustain: 1, attack: 0.1, release: 0.1, amplitude: 0.5; wait 1.2;"
    );
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("a cutoffto at or above Nyquist doesn't destabilize the filter (regression: a real bug caught during verification)", async () => {
    // at sampleRate 22050 the Nyquist frequency is 11025Hz; without clamping,
    // ramping toward or past it drove this project's Node backend's biquad
    // filter to NaN/Infinity output
    const data = await renderScore(
        "pulse 60; adnos_voice frequency: 220, wave: 1, cutoff: 100, cutoffto: 20000, q: 3, attack: 0.05, sustain: 2, release: 0.05, amplitude: 0.6; wait 0.1;",
        { sampleRate: 22050, tailSeconds: 0.3 }
    );
    assert.ok(data.every((v) => Number.isFinite(v)), "expected finite output throughout, found NaN/Infinity");
});

test("calling adnos_voice with the full journey panel renders finite, audible signal", async () => {
    const data = await renderScore(
        `pulse 60;
adnos_voice frequency: 165, frequencyto: 220, detune: 3, detuneto: 30, wave: 1, cutoff: 300, cutoffto: 5000, q: 1, qto: 8, pan: -0.6, panto: 0.6, curve: 1, attack: 0.1, sustain: 1.5, release: 0.2, amplitude: 0.5, delaytime: 0.2, feedback: 0.3;
wait 1.9;`,
        { tailSeconds: 0.5 }
    );
    assert.ok(data.every((v) => Number.isFinite(v)));
    assert.ok(data.some((v) => Math.abs(v) > 0.01));
});

test("adnos_voice validates its parameters in the score's vocabulary", async () => {
    const compiled = compile("pulse 60; adnos_voice frequency: -1; wait 1;");
    await assert.rejects(
        () => renderOfflineSequence(compiled.sequence, { sampleRate: 22050, repoRoot }),
        /'frequency' value for 'adnos_voice' MUST be greater than 0/
    );
});

test("adnos_voice rejects an invalid curve value", async () => {
    const compiled = compile("pulse 60; adnos_voice frequency: 220, curve: 2; wait 1;");
    await assert.rejects(
        () => renderOfflineSequence(compiled.sequence, { sampleRate: 22050, repoRoot }),
        /invalid 'curve' value for 'adnos_voice'/
    );
});

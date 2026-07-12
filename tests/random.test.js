const test = require("node:test");
const assert = require("node:assert/strict");
const { compile } = require("../engine");

/*
 * Regression tests for a_z_rotate / the `random` variable. The transformer
 * rebinds the ambient `variables` object on every compile; the utility used
 * to keep writing to the object captured at registration, so `random` was
 * silently 0 in every score.
 */

test("a_z_rotate assigns random integers in range", () => {
    const compiled = compile("pulse 60; a_z_rotate min: 220, max: 880; simple_wave frequency: random; wait 1;");
    const frequency = compiled.sequence[0].args.frequency;
    assert.ok(frequency >= 220 && frequency <= 880, `expected 220..880, got ${frequency}`);
    assert.equal(frequency, Math.floor(frequency));
});

test("a_z_rotate with integer: 0 assigns floats and survives variable copies", () => {
    const compiled = compile(
        "pulse 60; a_z_rotate min: 220, max: 880, integer: 0; f = random; g = f * 2; simple_wave frequency: g; wait 1;"
    );
    const frequency = compiled.sequence[0].args.frequency;
    assert.ok(frequency >= 440 && frequency <= 1760, `expected 440..1760, got ${frequency}`);
});

test("a_z_rotate re-rolls on every call inside repeat", () => {
    const compiled = compile(
        "pulse 60; repeat 8{ a_z_rotate min: 0, max: 1000000; simple_wave frequency: random; wait 1; }"
    );
    const frequencies = compiled.sequence.map((event) => event.args.frequency);
    assert.equal(frequencies.length, 8);
    frequencies.forEach((f) => assert.ok(f >= 0 && f <= 1000000));
    // eight rolls over a million values landing identical means the rebinding bug is back
    assert.ok(new Set(frequencies).size > 1, `all rolls identical: ${frequencies[0]}`);
});

test("random stays 0 when a_z_rotate was never called", () => {
    const compiled = compile("pulse 60; simple_wave frequency: random; wait 1;");
    assert.equal(compiled.sequence[0].args.frequency, 0);
});

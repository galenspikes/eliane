const test = require("node:test");
const assert = require("node:assert/strict");
const { compile } = require("../core/compile");

test("compile returns sequence and timeline parity", () => {
    const source = `
pulse 120;
simple_wave frequency: 220;
wait 0.5;
simple_wave frequency: 330;
`;
    const result = compile(source);
    assert.equal(result.event_count, 2);
    assert.equal(result.sequence.length, 2);
    assert.equal(result.timeline.length, 2);
    assert.equal(result.timeline[0].starts_at_ms, 0);
    assert.equal(result.timeline[1].starts_at_ms, 250);
    assert.equal(result.sequence[0].functionName, "simpleWave");
});

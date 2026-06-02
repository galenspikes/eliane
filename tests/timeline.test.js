const test = require("node:test");
const assert = require("node:assert/strict");
const { buildTimeline, planTimeline } = require("../engine/shared/timeline");

const sequence = [
    { functionName: "simpleWave", wait: 0, args: {}, bpm: 500 },
    { functionName: "simpleWave", wait: 250, args: {}, bpm: 500 }
];

test("buildTimeline computes absolute start positions", () => {
    const timeline = buildTimeline(sequence);
    assert.equal(timeline.length, 2);
    assert.equal(timeline[0].index, 0);
    assert.equal(timeline[0].starts_at_ms, 0);
    assert.equal(timeline[0].starts_at_seconds, 0);
    assert.equal(timeline[1].starts_at_ms, 250);
    assert.equal(timeline[1].starts_at_seconds, 0.25);
    // original event fields are preserved
    assert.equal(timeline[1].functionName, "simpleWave");
});

test("planTimeline adds tail to total duration", () => {
    assert.equal(planTimeline(sequence).totalSeconds, 0.25);
    assert.equal(planTimeline(sequence, { tailSeconds: 2 }).totalSeconds, 2.25);
    assert.equal(planTimeline([]).totalSeconds, 0);
});

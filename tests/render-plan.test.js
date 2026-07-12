const test = require("node:test");
const assert = require("node:assert/strict");
const { estimateEventDurationSeconds, planOfflineRender } = require("../engine/shared/render-plan");

test("estimates envelope duration plus delay tail", () => {
    const event = {
        functionName: "simpleWave",
        bpm: 1000,
        args: { attack: 1, sustain: 1, release: 2, delaytime: 0.5 }
    };
    // (1+1+2) pulses of 1s + 0.5 * 1s * 4 of delay tail
    assert.equal(estimateEventDurationSeconds(event, []), 6);
});

test("playSample accounts for the sample's own duration and rate", () => {
    const banks = [[{ duration: 4 }]];
    const event = { functionName: "playSample", bpm: 1000, args: { bank: 0, sample: 0, rate: 2 } };
    assert.equal(estimateEventDurationSeconds(event, banks), 2);
});

test("planOfflineRender places events on the absolute timeline and adds the tail", () => {
    const sequence = [
        { functionName: "simpleWave", wait: 0, args: { release: 1 }, bpm: 1000 },
        { functionName: "simpleWave", wait: 1500, args: { release: 1 }, bpm: 1000 }
    ];
    const { planned, renderSeconds } = planOfflineRender(sequence, [], { tailSeconds: 3 });
    assert.equal(planned[0].startsAtSeconds, 0);
    assert.equal(planned[1].startsAtSeconds, 1.5);
    // last event ends at 1.5 + 1s release, plus 3s tail
    assert.equal(renderSeconds, 5.5);
});

test("render length never collapses below one second", () => {
    const { renderSeconds } = planOfflineRender([], [], { tailSeconds: 0 });
    assert.equal(renderSeconds, 1);
});

test("a the_room call extends the render to cover its reverb tail", () => {
    const sequence = [
        { functionName: "theRoom", wait: 0, args: { size: 0.8 }, bpm: 1000 },
        { functionName: "simpleWave", wait: 0, args: { release: 0.2 }, bpm: 1000 }
    ];
    // roomTailSeconds(0.8) = 0.5 + 0.8*7 = 6.1s, well past the default 2s tail
    const { renderSeconds } = planOfflineRender(sequence, [], {});
    assert.equal(renderSeconds, 0.2 + (0.5 + 0.8 * 7));
});

test("a the_room call with a default size still extends the tail", () => {
    const sequence = [{ functionName: "theRoom", wait: 0, args: {}, bpm: 1000 }];
    // the instrument's own default size is 0.6; render-plan.js mirrors that default.
    // a lone theRoom event still carries the 0.05s base-case minimum duration.
    const { renderSeconds } = planOfflineRender(sequence, [], { tailSeconds: 0 });
    assert.equal(renderSeconds, 0.05 + (0.5 + 0.6 * 7));
});

test("an explicit tailSeconds longer than the room tail still wins", () => {
    const sequence = [{ functionName: "theRoom", wait: 0, args: { size: 0.1 }, bpm: 1000 }];
    const { renderSeconds } = planOfflineRender(sequence, [], { tailSeconds: 30 });
    assert.equal(renderSeconds, 0.05 + 30);
});

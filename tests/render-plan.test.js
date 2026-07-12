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

const test = require("node:test");
const assert = require("node:assert/strict");
const { createElianeBrowserRuntime } = require("../engine/runtime/browser-runtime");

/*
 * The runtime takes an injectable clock + timers, so we drive it with a
 * virtual clock: fireNext(latenessMs) jumps time to the next due timer
 * (optionally late, simulating a busy main thread) and runs its callback.
 */
function createVirtualClock() {
    let currentMs = 0;
    let nextId = 1;
    const timers = new Map();
    return {
        now: () => currentMs,
        setTimer(fn, delayMs) {
            const id = nextId++;
            timers.set(id, { fireAt: currentMs + delayMs, fn });
            return id;
        },
        clearTimer(id) {
            timers.delete(id);
        },
        fireNext(latenessMs = 0) {
            const due = [...timers.entries()].sort((a, b) => a[1].fireAt - b[1].fireAt)[0];
            if (!due) {
                return false;
            }
            const [id, timer] = due;
            timers.delete(id);
            currentMs = Math.max(currentMs, timer.fireAt + latenessMs);
            timer.fn();
            return true;
        },
        pendingCount: () => timers.size
    };
}

/*
 * Minimal harness mirroring the browser wiring in ui/js/globals.js: an
 * instrument records when it ran and calls dispatchNext to keep the
 * sequence going, exactly like the real functions_register convention.
 */
function createHarness(sequence, extraConfig = {}) {
    const clock = createVirtualClock();
    const executed = [];
    const errors = [];
    const runtime = createElianeBrowserRuntime({
        ...extraConfig,
        reportError: (msg) => errors.push(msg),
        getFunctions: () => ({
            testSynth(nextEvent, args) {
                executed.push({ at: clock.now(), tag: args.tag });
                if (nextEvent) {
                    runtime.dispatchNext(nextEvent);
                }
            }
        }),
        getSequence: () => sequence,
        now: clock.now,
        setTimer: clock.setTimer,
        clearTimer: clock.clearTimer
    });
    return { clock, executed, errors, runtime };
}

function event(wait, tag) {
    return { functionName: "testSynth", wait, args: { tag }, bpm: 1000 };
}

test("events fire at their scored absolute times", () => {
    const { clock, executed, runtime } = createHarness([
        event(0, "a"),
        event(250, "b"),
        event(250, "c"),
        event(500, "d")
    ]);
    runtime.start();
    while (clock.fireNext()) {
        // drain punctually
    }
    assert.deepEqual(
        executed.map((e) => e.at),
        [0, 250, 500, 1000]
    );
});

test("timer lateness does not accumulate as drift", () => {
    const { clock, executed, runtime } = createHarness([
        event(0, "a"),
        event(250, "b"),
        event(250, "c"),
        event(250, "d")
    ]);
    runtime.start();
    while (clock.fireNext(30)) {
        // every callback fires 30ms late, as on a busy main thread
    }
    // with naive chained setTimeout these would land at 30/310/590/870
    // (30ms compounding per event); against an absolute origin the error
    // stays bounded at the per-callback lateness
    assert.deepEqual(
        executed.map((e) => e.at),
        [30, 280, 530, 780]
    );
});

test("a single long stall is absorbed and playback re-locks to the grid", () => {
    const { clock, executed, runtime } = createHarness([
        event(0, "a"),
        event(100, "b"),
        event(100, "c"),
        event(400, "d")
    ]);
    runtime.start();
    clock.fireNext(); // a at 0
    clock.fireNext(350); // b stalls until 450, past c's scored time of 200
    clock.fireNext(); // c fires as soon as possible
    clock.fireNext(); // d's scored time of 600 is still ahead
    assert.deepEqual(
        executed.map((e) => e.tag),
        ["a", "b", "c", "d"]
    );
    assert.equal(executed[1].at, 450);
    assert.equal(executed[2].at, 450); // clamped: already overdue
    assert.equal(executed[3].at, 600); // back on the scored grid, stall not inherited
});

test("stop clears the pending timers and halts the sequence", () => {
    const { clock, executed, runtime } = createHarness([event(0, "a"), event(250, "b")]);
    runtime.start();
    clock.fireNext();
    runtime.stop();
    assert.equal(clock.pendingCount(), 0);
    assert.equal(clock.fireNext(), false);
    assert.deepEqual(
        executed.map((e) => e.tag),
        ["a"]
    );
});

test("start while playing replaces the run instead of layering over it", () => {
    const { clock, executed, runtime } = createHarness([event(0, "a"), event(250, "b")]);
    runtime.start();
    clock.fireNext(); // a from the first run
    runtime.start(); // restart mid-piece
    while (clock.fireNext()) {
        // drain the second run
    }
    assert.deepEqual(
        executed.map((e) => e.tag),
        ["a", "a", "b"]
    );
});

test("callbacks from a superseded run are ignored even if clearing missed them", () => {
    const sequence = [event(0, "a"), event(250, "b")];
    const clock = createVirtualClock();
    const executed = [];
    const runtime = createElianeBrowserRuntime({
        getFunctions: () => ({
            testSynth(nextEvent, args) {
                executed.push(args.tag);
                if (nextEvent) {
                    runtime.dispatchNext(nextEvent);
                }
            }
        }),
        getSequence: () => sequence,
        now: clock.now,
        setTimer: clock.setTimer,
        clearTimer: () => {} // simulate a timer already dequeued when stop() ran
    });
    runtime.start();
    runtime.stop();
    while (clock.fireNext()) {
        // stale timer still fires, but the generation guard drops it
    }
    assert.deepEqual(executed, []);
});

test("an empty sequence reports instead of throwing", () => {
    const { errors, runtime } = createHarness([]);
    runtime.start();
    assert.deepEqual(errors, ["there's nothing to play =("]);
});

test("onEvent reports each executed event's index for position displays", () => {
    const seen = [];
    const { clock, runtime } = createHarness(
        [event(0, "a"), event(250, "b"), event(250, "c")],
        { onEvent: (index, evt) => seen.push([index, evt.args.tag]) }
    );
    runtime.start();
    while (clock.fireNext()) {
        // drain
    }
    assert.deepEqual(seen, [
        [0, "a"],
        [1, "b"],
        [2, "c"]
    ]);
});

test("a throwing onEvent never breaks the sequence", () => {
    const { clock, executed, runtime } = createHarness([event(0, "a"), event(250, "b")], {
        onEvent: () => {
            throw new Error("display code gone wrong");
        }
    });
    runtime.start();
    while (clock.fireNext()) {
        // drain
    }
    assert.deepEqual(
        executed.map((e) => e.tag),
        ["a", "b"]
    );
});

test("getPositionMs tracks elapsed play time and freezes on stop", () => {
    const { clock, runtime } = createHarness([event(0, "a"), event(500, "b")]);
    assert.equal(runtime.isRunning(), false);
    assert.equal(runtime.getPositionMs(), 0);
    runtime.start();
    assert.equal(runtime.isRunning(), true);
    clock.fireNext(); // a at 0
    clock.fireNext(120); // b scored at 500, fires at 620
    assert.equal(runtime.getPositionMs(), 620);
    runtime.stop();
    assert.equal(runtime.isRunning(), false);
    assert.equal(runtime.getPositionMs(), 620); // frozen where stop caught it
    runtime.start();
    assert.equal(runtime.getPositionMs(), 0); // restart re-zeroes the origin
});

test("an unknown function name is reported in the score's vocabulary", () => {
    const { clock, errors, runtime } = createHarness([
        { functionName: "notThere", wait: 0, args: {}, bpm: 1000 }
    ]);
    runtime.start();
    clock.fireNext();
    assert.deepEqual(errors, ["'notThere' is not a function."]);
});

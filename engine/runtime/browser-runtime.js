/*
 * Browser playback runtime. Dispatches sequence events against an absolute
 * time origin, so a late timer callback never delays the events after it —
 * lateness is absorbed instead of accumulating as drift over the piece.
 * Owns its timers (stop/restart never touch anyone else's timeouts) and loads
 * as CommonJS in Node (so the scheduler is unit-testable with a virtual
 * clock) and as window.createElianeBrowserRuntime in the browser.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.createElianeBrowserRuntime = api.createElianeBrowserRuntime;
    }
})(function () {
    function createElianeBrowserRuntime(config) {
        const reportError = config.reportError || (() => {});
        const getFunctions = config.getFunctions;
        const getSequence = config.getSequence;
        const onEvent = config.onEvent || (() => {});
        // clock and timers are injectable so tests can drive a virtual clock
        const now = config.now || (() => performance.now());
        const setTimer = config.setTimer || ((fn, ms) => setTimeout(fn, ms));
        const clearTimer = config.clearTimer || ((id) => clearTimeout(id));

        let sequenceIndex = 0;
        let originMs = 0; // clock reading when start() was called
        let scheduledMs = 0; // scored time of the last dispatched event, relative to origin
        let generation = 0; // bumped by start()/stop(); callbacks from older runs no-op
        let running = false;
        let frozenPositionMs = 0; // position at the moment stop() was called
        const pendingTimers = new Set();

        function executeEvent(event) {
            const currentFunctions = getFunctions();
            const currentSequence = getSequence();
            const { functionName, args, bpm } = event;
            try {
                const fn = currentFunctions[functionName];
                if (!fn) {
                    throw new TypeError(`'${functionName}' is not a function.`);
                }
                const next = sequenceIndex < currentSequence.length ? currentSequence[sequenceIndex] : null;
                fn(next, args, bpm);
            } catch (error) {
                const asText = error && error.toString ? error.toString() : String(error);
                const chunks = asText.split(":");
                if (chunks[0] === "TypeError") {
                    reportError(`'${functionName}' is not a function.`);
                    return;
                }
                reportError((chunks[1] || asText).trim());
            }
        }

        function dispatch(event) {
            // target the score's absolute time — origin + sum of waits — rather
            // than "event.wait after whenever the previous callback fired"
            scheduledMs += event.wait;
            const delay = Math.max(0, originMs + scheduledMs - now());
            const runGeneration = generation;
            const timer = setTimer(() => {
                pendingTimers.delete(timer);
                if (runGeneration !== generation) {
                    return; // stop()/start() superseded this run
                }
                sequenceIndex += 1;
                try {
                    onEvent(sequenceIndex - 1, event); // display code must never break time
                } catch {
                    /* ignore */
                }
                executeEvent(event);
            }, delay);
            pendingTimers.add(timer);
        }

        function dispatchNext(next) {
            dispatch(next);
        }

        function stop() {
            if (running) {
                frozenPositionMs = now() - originMs;
            }
            running = false;
            generation += 1;
            pendingTimers.forEach((timer) => clearTimer(timer));
            pendingTimers.clear();
        }

        function start() {
            stop(); // replace any run in flight instead of layering over it
            const currentSequence = getSequence();
            if (currentSequence.length === 0) {
                reportError("there's nothing to play =(");
                return;
            }
            sequenceIndex = 0;
            originMs = now();
            scheduledMs = 0;
            frozenPositionMs = 0;
            running = true;
            dispatch(currentSequence[0]);
        }

        // elapsed play time in ms; freezes where stop() caught it. The runtime
        // doesn't know the piece's scored length — callers clamp against their
        // timeline (see planTimeline) if they want an end-of-piece display.
        function getPositionMs() {
            return running ? now() - originMs : frozenPositionMs;
        }

        function isRunning() {
            return running;
        }

        return {
            start,
            dispatchNext,
            stop,
            getPositionMs,
            isRunning
        };
    }

    return { createElianeBrowserRuntime };
});

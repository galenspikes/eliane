/*
 * Timeline builder shared by the browser compiler, the Node compiler and the
 * render CLI. Single source of truth for turning a sequence of events into an
 * absolute timeline. Loads as a CommonJS module in Node and attaches to
 * window.elianeTimeline in the browser.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.elianeTimeline = api;
    }
})(function () {
    function buildTimeline(sequence) {
        let cursorMs = 0;
        return sequence.map((event, index) => {
            cursorMs += event.wait;
            return {
                index,
                starts_at_ms: cursorMs,
                starts_at_seconds: cursorMs / 1000,
                ...event
            };
        });
    }

    function planTimeline(sequence, options = {}) {
        const tailSeconds = options.tailSeconds || 0;
        const events = buildTimeline(sequence);
        const lastStart = events.length > 0 ? events[events.length - 1].starts_at_seconds : 0;
        return {
            events,
            totalSeconds: lastStart + tailSeconds
        };
    }

    return { buildTimeline, planTimeline };
});

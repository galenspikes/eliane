function planTimeline(sequence, options = {}) {
    let cursorMs = 0;
    const tailSeconds = options.tailSeconds || 0;

    const events = sequence.map((event, index) => {
        cursorMs += event.wait;
        return {
            index,
            starts_at_ms: cursorMs,
            starts_at_seconds: cursorMs / 1000,
            ...event
        };
    });

    const totalSeconds = (events.length > 0 ? events[events.length - 1].starts_at_seconds : 0) + tailSeconds;
    return {
        events,
        totalSeconds
    };
}

module.exports = {
    planTimeline
};

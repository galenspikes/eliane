function createRuntimeState(initial = {}) {
    return {
        sequence: [],
        sequenceIndex: 0,
        reportError: initial.reportError || (() => {}),
        setSequence(nextSequence) {
            this.sequence = nextSequence;
            this.sequenceIndex = 0;
        }
    };
}

function createBrowserScheduler(state, functionsRegistry) {
    function execute(event) {
        const { functionName, args, bpm } = event;
        try {
            const fn = functionsRegistry[functionName];
            if (!fn) {
                throw new TypeError(`'${functionName}' is not a function.`);
            }
            const next = state.sequenceIndex < state.sequence.length ? state.sequence[state.sequenceIndex] : null;
            fn(next, args, bpm);
        } catch (error) {
            const asText = error && error.toString ? error.toString() : String(error);
            const chunks = asText.split(":");
            if (chunks[0] === "TypeError") {
                state.reportError(`'${functionName}' is not a function.`);
                return;
            }
            state.reportError((chunks[1] || asText).trim());
        }
    }

    function dispatch(event) {
        const { wait } = event;
        return setTimeout(() => {
            state.sequenceIndex += 1;
            execute(event);
        }, wait);
    }

    return { dispatch };
}

module.exports = {
    createRuntimeState,
    createBrowserScheduler
};

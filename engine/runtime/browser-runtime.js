(function attachBrowserRuntime(globalScope) {
    function createElianeBrowserRuntime(config) {
        const reportError = config.reportError || (() => {});
        const getFunctions = config.getFunctions;
        const getSequence = config.getSequence;

        let sequenceIndex = 0;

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
            setTimeout(() => {
                sequenceIndex += 1;
                executeEvent(event);
            }, event.wait);
        }

        function dispatchNext(next) {
            dispatch(next);
        }

        function start() {
            const currentSequence = getSequence();
            sequenceIndex = 0;
            if (currentSequence.length === 0) {
                reportError("there's nothing to play =(");
                return;
            }
            dispatch(currentSequence[0]);
        }

        return {
            start,
            dispatchNext
        };
    }

    globalScope.createElianeBrowserRuntime = createElianeBrowserRuntime;
})(window);

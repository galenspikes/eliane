(function attachBrowserCompiler(globalScope) {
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

    globalScope.elianeCompile = function elianeCompile(code, options = {}) {
        const tokens = lexer(code);
        const ast = giveMeMyAST(tokens);
        transformer(ast, true);

        const compiled = {
            event_count: sequence.length,
            sequence: sequence.map((event) => ({ ...event, args: { ...event.args } })),
            timeline: buildTimeline(sequence)
        };

        if (options.includeAst) {
            compiled.ast = ast;
        }
        if (options.includeTokens) {
            compiled.tokens = tokens;
        }
        return compiled;
    };
})(window);

/*
 * Browser compile glue. Wires the global interpreter (lexer / giveMeMyAST /
 * transformer from engine/shared/interpreter.js) and the shared timeline builder
 * (window.elianeTimeline) into a single window.elianeCompile entry the UI calls.
 */
(function attachBrowserCompiler(globalScope) {
    globalScope.elianeCompile = function elianeCompile(code, options = {}) {
        const tokens = lexer(code);
        const ast = giveMeMyAST(tokens);
        transformer(ast, true);

        const compiled = {
            event_count: sequence.length,
            sequence: sequence.map((event) => ({ ...event, args: { ...event.args } })),
            timeline: window.elianeTimeline.buildTimeline(sequence)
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

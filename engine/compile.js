const vm = require("node:vm");
const { runInterpreter } = require("./shared/load-shared");
const { registerCoreUtilities } = require("./shared/core-utilities");
const { buildTimeline } = require("./shared/timeline");

function createCompilerRuntime() {
    const runtime = {
        sequence: [],
        bpm: 1000,
        wait: 0,
        variables: { random: 0 },
        sequenceIndex: 0,
        functions: {},
        utilities: [],
        samples: [],
        errorLog: {
            classList: { add: () => {}, remove: () => {} },
            innerText: "",
            innerHTML: ""
        },
        setTimeout,
        clearTimeout,
        console
    };

    registerCoreUtilities({ variables: runtime.variables, utilities: runtime.utilities });
    return runtime;
}

function compile(code, options = {}) {
    const runtime = createCompilerRuntime();
    const context = vm.createContext(runtime);
    runInterpreter(context);

    const tokens = context.lexer(code);
    const ast = context.giveMeMyAST(tokens);
    context.transformer(ast, true);

    const sequence = context.sequence.map((event) => ({ ...event, args: { ...event.args } }));
    const payload = {
        event_count: sequence.length,
        sequence,
        timeline: buildTimeline(sequence)
    };

    if (options.includeAst) {
        payload.ast = ast;
    }
    if (options.includeTokens) {
        payload.tokens = tokens;
    }
    return payload;
}

module.exports = {
    compile,
    buildTimeline
};

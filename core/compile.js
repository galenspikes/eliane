const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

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

    function aZRotate({ min = 0, max = 10, integer = 1 }) {
        if (min > max) {
            throw new Error("invalid values for 'a_z_rotate', 'max' MUST be greater than 'min'");
        }
        if (integer < 0 || integer > 1 || integer - parseInt(integer) > 0) {
            throw new Error("invalid 'integer' value for 'a_z_rotate', allowed values -> 0 (no) or 1 (yes)");
        }
        if (integer) {
            runtime.variables.random = Math.floor(Math.random() * (max - min + 1)) + min;
            return runtime.variables.random;
        }
        const n = Math.random() * (max - min) + min;
        runtime.variables.random = Math.random() > 0.9 ? max : n;
        return runtime.variables.random;
    }

    runtime.utilities.push({
        name: "a_z_rotate",
        function: aZRotate
    });

    return runtime;
}

function loadInterpreter(context) {
    const interpreterPath = path.join(__dirname, "..", "js", "interpreter.js");
    const source = fs.readFileSync(interpreterPath, "utf8");
    vm.runInContext(source, context, { filename: interpreterPath });
}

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

function compile(code, options = {}) {
    const runtime = createCompilerRuntime();
    const context = vm.createContext(runtime);
    loadInterpreter(context);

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

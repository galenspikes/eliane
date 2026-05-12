#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { compile } = require("../core/compile");

function usage() {
    console.error(
`Usage:
  node cli/eliane-compile.js <input-file|-> [--out <output-file>] [--ast]

Examples:
  node cli/eliane-compile.js piece.eliane
  node cli/eliane-compile.js piece.eliane --out piece.sequence.json
  node cli/eliane-compile.js piece.eliane --ast --out piece.compile.json`
    );
}

function parseArgs(argv) {
    const args = {
        input: null,
        out: null,
        includeAst: false
    };

    for (let i = 0; i < argv.length; i++) {
        const token = argv[i];
        if (!args.input && (token === "-" || !token.startsWith("-"))) {
            args.input = token;
            continue;
        }
        if (token === "--out" || token === "-o") {
            args.out = argv[++i];
            continue;
        }
        if (token === "--ast") {
            args.includeAst = true;
            continue;
        }
        if (token === "--help" || token === "-h") {
            usage();
            process.exit(0);
        }
        throw new Error(`Unknown argument '${token}'.`);
    }

    if (!args.input) {
        throw new Error("Missing input file.");
    }
    return args;
}

function readInput(inputArg) {
    if (inputArg === "-") {
        return fs.readFileSync(0, "utf8");
    }
    const inputPath = path.resolve(inputArg);
    return fs.readFileSync(inputPath, "utf8");
}

function main() {
    try {
        const args = parseArgs(process.argv.slice(2));
        const code = readInput(args.input);
        const payload = compile(code, { includeAst: args.includeAst });

        const output = JSON.stringify(payload, null, 2);
        if (args.out) {
            const outPath = path.resolve(args.out);
            fs.writeFileSync(outPath, output);
            console.log(`Wrote ${payload.event_count} events to ${outPath}`);
        } else {
            process.stdout.write(output + "\n");
        }
    } catch (error) {
        console.error(error.message || String(error));
        usage();
        process.exit(1);
    }
}

main();

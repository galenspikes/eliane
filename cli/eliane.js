#!/usr/bin/env node

/*
 * éliane command dispatcher. Routes `eliane <subcommand>` to the matching CLI:
 *   eliane compile ...   ->  cli/eliane-compile.js
 *   eliane render  ...   ->  cli/eliane-render.js
 *   eliane repl          ->  cli/eliane-repl.js
 */
const path = require("node:path");

const COMMANDS = {
    compile: "eliane-compile.js",
    render: "eliane-render.js",
    repl: "eliane-repl.js"
};

function usage() {
    console.error(`Usage: eliane <command> [options]

Commands:
  compile   compile an .eliane script to sequence JSON
  render    render an .eliane script to a WAV file
  repl      start the interactive REPL

Run 'eliane <command> --help' for command-specific options.`);
}

const [command, ...rest] = process.argv.slice(2);

if (!command || command === "--help" || command === "-h") {
    usage();
    process.exit(command ? 0 : 1);
}

const target = COMMANDS[command];
if (!target) {
    console.error(`Unknown command '${command}'.\n`);
    usage();
    process.exit(1);
}

// hand off argv to the subcommand module
process.argv = [process.argv[0], path.join(__dirname, target), ...rest];
require(path.join(__dirname, target));

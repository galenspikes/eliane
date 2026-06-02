/*
 * Single loader for the two big shared scripts (the language interpreter and the
 * instrument register). Both are plain global-defining scripts that resolve a
 * handful of ambient symbols (context, helpers, sequence, functions, ...) — the
 * browser satisfies those via <script> globals, Node satisfies them via a vm
 * context. This module centralises the disk reads so the Node compiler and the
 * Node renderer load the exact same files from one place.
 */
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const interpreterPath = path.join(__dirname, "interpreter.js");
const functionsPath = path.join(__dirname, "functions_register.js");

function runInterpreter(context) {
    const source = fs.readFileSync(interpreterPath, "utf8");
    vm.runInContext(source, context, { filename: interpreterPath });
}

function loadFunctions(context) {
    const source = fs.readFileSync(functionsPath, "utf8");
    vm.runInContext(source, context, { filename: functionsPath });
}

module.exports = {
    interpreterPath,
    functionsPath,
    runInterpreter,
    loadFunctions
};

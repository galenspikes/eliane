/*
 * Public library entry point for the éliane engine. Embed the engine in other
 * Node programs:
 *
 *   const eliane = require("eliane");
 *   const { sequence } = eliane.compile("pulse 60; simple_wave frequency: 220; wait 1;");
 *   const wav = await eliane.renderToWav("pulse 60; simple_wave frequency: 220; wait 1;");
 *
 * Browser embedding does not go through this file (Web Audio needs a browser);
 * load the ui/ scripts and use window.elianeCompile instead.
 */
const path = require("node:path");
const { compile, buildTimeline } = require("./compile");
const { planTimeline } = require("./shared/timeline");
const { renderOfflineSequence } = require("./audio/node-offline-adapter");
const { encodeWav } = require("./shared/wav-encode");
const pkg = require("../package.json");

const REPO_ROOT = path.join(__dirname, "..");

async function renderToBuffer(source, options = {}) {
    const compiled = compile(source);
    const result = await renderOfflineSequence(compiled.sequence, {
        repoRoot: REPO_ROOT,
        ...options
    });
    return { ...result, compiled };
}

async function renderToWav(source, options = {}) {
    const { rendered } = await renderToBuffer(source, options);
    return encodeWav(rendered);
}

module.exports = {
    compile,
    buildTimeline,
    planTimeline,
    renderOfflineSequence,
    renderToBuffer,
    renderToWav,
    encodeWav,
    version: pkg.version
};

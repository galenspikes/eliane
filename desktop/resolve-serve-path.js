/*
 * Pure path-resolution logic, split out of main.js so it's unit-testable
 * without an Electron runtime (electron's own module can only be required
 * inside an Electron process).
 *
 * Dev mode: this file sits at repo-root/desktop/resolve-serve-path.js, so
 * ../scripts/serve.js resolves straight to the real repo.
 *
 * Packaged mode: electron-builder's extraResources config copies
 * engine/ui/samples/scripts into resourcesPath/app/..., preserving their
 * relative layout. Requiring the COPY there (rather than the asar-bundled
 * main.js's own ../) lands serve.js's own __dirname-relative REPO_ROOT
 * constant on that same copy, correctly.
 */
const path = require("node:path");

function resolveServeJsPath({ isPackaged, resourcesPath, dirname }) {
    return isPackaged
        ? path.join(resourcesPath, "app", "scripts", "serve.js")
        : path.join(dirname, "..", "scripts", "serve.js");
}

module.exports = { resolveServeJsPath };

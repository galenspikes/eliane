const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { resolveServeJsPath } = require("../desktop/resolve-serve-path");

test("dev mode resolves to the real repo's scripts/serve.js", () => {
    const dirname = "/home/user/eliane/desktop";
    const resolved = resolveServeJsPath({ isPackaged: false, resourcesPath: "/unused", dirname });
    assert.equal(resolved, path.join(dirname, "..", "scripts", "serve.js"));
});

test("packaged mode resolves to the extraResources copy under resourcesPath/app", () => {
    const resourcesPath = "/Applications/eliane.app/Contents/Resources";
    const resolved = resolveServeJsPath({ isPackaged: true, resourcesPath, dirname: "/unused" });
    assert.equal(resolved, path.join(resourcesPath, "app", "scripts", "serve.js"));
});

test("packaged mode never falls back to the dev-mode relative path", () => {
    // regression: an earlier version of main.js always required "../scripts/serve"
    // relative to itself, which is wrong once electron-builder's asar packing
    // moves main.js away from a real ../scripts sibling
    const resolved = resolveServeJsPath({ isPackaged: true, resourcesPath: "/resources", dirname: "/some/asar/path" });
    assert.ok(!resolved.includes("/some/asar/path"));
    assert.ok(resolved.startsWith("/resources"));
});

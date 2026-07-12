const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const desktopDir = path.join(__dirname, "..", "desktop");
const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, "package.json"), "utf8"));

// minimal glob-to-regex for the simple, single-star patterns used in this
// project's electron-builder "files" config only — not a general glob engine
function globToRegExp(pattern) {
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp(`^${escaped}$`);
}

test("every top-level .js file in desktop/ is covered by the electron-builder 'files' config", () => {
    // regression: an earlier version of desktop/package.json listed
    // ["main.js", "package.json"] explicitly, silently excluding
    // resolve-serve-path.js from the packaged app.asar — main.js's own
    // require("./resolve-serve-path") then failed at runtime with
    // "Cannot find module", but only in a packaged build, never in dev mode
    // (where npm start runs straight from the source directory) — a real bug
    // found only by actually building and launching the packaged app.
    const jsFiles = fs.readdirSync(desktopDir).filter((name) => name.endsWith(".js"));
    assert.ok(jsFiles.length > 0, "expected at least one .js file in desktop/ to check against");

    const patterns = pkg.build.files.map(globToRegExp);
    const uncovered = jsFiles.filter((file) => !patterns.some((re) => re.test(file)));
    assert.deepEqual(uncovered, [], `these desktop/*.js files aren't matched by build.files: ${uncovered.join(", ")}`);
});

test("desktop/main.js only requires local files that actually exist", () => {
    const mainJs = fs.readFileSync(path.join(desktopDir, "main.js"), "utf8");
    const localRequires = [...mainJs.matchAll(/require\(["'](\.\/[^"']+)["']\)/g)].map((m) => m[1]);
    assert.ok(localRequires.length > 0, "expected at least one local require in main.js to check");
    for (const req of localRequires) {
        const resolved = require.resolve(path.join(desktopDir, req));
        assert.ok(fs.existsSync(resolved), `main.js requires '${req}' but ${resolved} doesn't exist`);
    }
});

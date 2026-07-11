#!/usr/bin/env node
/*
 * Scheduler drift measurement (ROADMAP phase 0, stories C1/P3).
 *
 * Serves the repo, opens /ui/ in a real Chromium, plays a score with a known
 * grid, records when each event actually fires, and reports how far playback
 * deviates from the scored timeline. Two numbers matter:
 *
 *   - max |deviation|: worst single event (bounded by main-thread jitter)
 *   - drift trend:     late-piece deviation minus early-piece deviation —
 *                      the number that used to grow without bound
 *
 * Usage:
 *   npm i --no-save playwright-core   # one-time; not a project dependency
 *   node scripts/measure-drift.js [--events 60] [--grid 250] [--tolerance 30]
 *
 * Chromium is found via $CHROMIUM_PATH or a few common install locations.
 * Exits non-zero when max deviation exceeds --tolerance (ms) or the drift
 * trend exceeds half of it.
 */

/* global window, document, functions */
// ^ page-side globals referenced inside the page.evaluate callbacks below

const http = require("http");
const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
    const args = { events: 60, grid: 250, tolerance: 30 };
    for (let i = 0; i < argv.length; i += 2) {
        const key = String(argv[i] || "").replace(/^--/, "");
        if (key in args) {
            args[key] = Number(argv[i + 1]);
        }
    }
    return args;
}

function findChromium() {
    const candidates = [
        process.env.CHROMIUM_PATH,
        "/opt/pw-browsers/chromium",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/google-chrome"
    ].filter(Boolean);
    const found = candidates.find((candidate) => fs.existsSync(candidate));
    if (!found) {
        console.error("no Chromium found; set CHROMIUM_PATH to a chromium/chrome executable");
        process.exit(1);
    }
    return found;
}

const MIME = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".wav": "audio/wav"
};

function serveRepo() {
    const server = http.createServer((req, res) => {
        const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
        let filePath = path.join(REPO_ROOT, urlPath);
        if (!filePath.startsWith(REPO_ROOT)) {
            res.writeHead(403).end();
            return;
        }
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
            filePath = path.join(filePath, "index.html");
        }
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(404).end();
                return;
            }
            res.writeHead(200, { "content-type": MIME[path.extname(filePath)] || "application/octet-stream" });
            res.end(data);
        });
    });
    return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function main() {
    const { events, grid, tolerance } = parseArgs(process.argv.slice(2));

    let chromium;
    try {
        ({ chromium } = require("playwright-core"));
    } catch {
        console.error("playwright-core is not installed; run: npm i --no-save playwright-core");
        process.exit(1);
    }

    // pulse 60 makes one pulse 1000ms, so `wait` is the grid in seconds
    const score = `pulse 60;\nrepeat ${events}{\n   simple_wave frequency: 220, amplitude: 0.1, release: 0.1;\n   wait ${grid / 1000};\n}`;

    const server = await serveRepo();
    const port = server.address().port;
    const browser = await chromium.launch({
        executablePath: findChromium(),
        args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"]
    });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/ui/`);
    await page.waitForFunction(() => document.querySelector(".info p").innerText.startsWith("Welcome"), null, {
        timeout: 30000
    });

    await page.evaluate(() => {
        window.__fired = [];
        const original = functions.simpleWave;
        functions.simpleWave = function (next, args, bpm) {
            window.__fired.push(performance.now());
            return original.call(this, next, args, bpm);
        };
    });
    await page.fill("textarea", score);
    await page.click(".play");
    await page.waitForFunction((n) => window.__fired.length >= n, events, {
        timeout: events * grid + 30000
    });
    const fired = await page.evaluate(() => window.__fired);
    await browser.close();
    server.close();

    const deviations = fired.map((t, i) => t - fired[0] - i * grid);
    const absDeviations = deviations.map(Math.abs);
    const maxAbs = Math.max(...absDeviations);
    const mean = absDeviations.reduce((a, b) => a + b, 0) / absDeviations.length;
    const head = deviations.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
    const tail = deviations.slice(-5).reduce((a, b) => a + b, 0) / 5;
    const trend = tail - head;

    console.log(`score: ${events} events on a ${grid}ms grid (${((events * grid) / 1000).toFixed(1)}s)`);
    console.log(`max |deviation|: ${maxAbs.toFixed(1)}ms`);
    console.log(`mean |deviation|: ${mean.toFixed(1)}ms`);
    console.log(`drift trend (last 5 events vs first 5): ${trend.toFixed(1)}ms`);

    const pass = maxAbs <= tolerance && Math.abs(trend) <= tolerance / 2;
    console.log(pass ? `PASS (tolerance ${tolerance}ms)` : `FAIL (tolerance ${tolerance}ms)`);
    process.exit(pass ? 0 : 1);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});

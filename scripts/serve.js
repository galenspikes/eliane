#!/usr/bin/env node
/*
 * Zero-dependency local server for the éliane studio: `npm start` runs this,
 * serves the repo root (the UI needs ../engine and ../samples), and opens
 * your browser at /ui/. Also used by measure-drift so there is exactly one
 * static server implementation in the repo.
 *
 *   npm start                    # port 8000 (or the next free one)
 *   PORT=9000 npm start          # pick a port
 *   BROWSER=firefox npm start    # open a specific browser (BROWSER=none to not open one)
 */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const REPO_ROOT = path.resolve(__dirname, "..");

const MIME = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".wav": "audio/wav",
    ".md": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml"
};

function createRepoServer() {
    return http.createServer((req, res) => {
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
}

function openBrowser(url) {
    // BROWSER picks the browser (e.g. BROWSER=firefox npm start); BROWSER=none skips opening
    const preferred = process.env.BROWSER;
    if (preferred === "none") {
        return;
    }
    let command;
    let args;
    if (preferred) {
        if (process.platform === "darwin") {
            [command, args] = ["open", ["-a", preferred, url]];
        } else if (process.platform === "win32") {
            [command, args] = ["cmd", ["/c", "start", "", preferred, url]];
        } else {
            [command, args] = [preferred, [url]];
        }
    } else {
        const openers = { darwin: ["open", [url]], win32: ["cmd", ["/c", "start", "", url]] };
        [command, args] = openers[process.platform] || ["xdg-open", [url]];
    }
    try {
        spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
    } catch {
        // no opener available; the printed URL is enough
    }
}

function start(port, attemptsLeft) {
    const server = createRepoServer();
    server.on("error", (err) => {
        if (err.code === "EADDRINUSE" && attemptsLeft > 0) {
            start(port + 1, attemptsLeft - 1);
        } else {
            console.error(err.message);
            process.exit(1);
        }
    });
    server.listen(port, () => {
        const url = `http://localhost:${port}/ui/`;
        console.log(`éliane is running at ${url}`);
        console.log("write a score, press play (ctrl/cmd+enter), press render to export a WAV.");
        console.log("ctrl+c stops the server.");
        openBrowser(url);
    });
}

if (require.main === module) {
    start(Number(process.env.PORT || process.argv[2] || 8000), 10);
}

module.exports = { createRepoServer };

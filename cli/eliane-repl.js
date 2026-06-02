#!/usr/bin/env node

/*
 * Interactive éliane REPL. Type éliane statements line by line; each line is
 * appended to an in-memory script and compiled immediately for instant feedback
 * (a line that fails to compile is rolled back so the buffer stays valid). Meta
 * commands start with ":". Because Web Audio needs a browser, playback renders
 * the current buffer to a temp WAV and hands it to a system audio player.
 */
const os = require("node:os");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const { spawn, spawnSync } = require("node:child_process");
const { compile, renderToWav } = require("../engine");

const META_HELP = `
éliane REPL commands:
  :play              render and play the current script
  :render <file>     render the current script to a WAV file
  :show              print the current script
  :clear             empty the current script
  :help              show this help
  :quit / :exit      leave the REPL

Anything else is treated as éliane source and appended to the script.
Example:  pulse 60        then    simple_wave frequency: 220, sustain: 1;    then    :play
`;

function resolvePlayer() {
    if (process.env.ELIANE_PLAYER) {
        const [command, ...args] = process.env.ELIANE_PLAYER.split(" ");
        return { command, args };
    }
    if (process.platform === "win32") {
        return null; // handled inline via powershell in playFile
    }
    const candidates = [
        { command: "ffplay", args: ["-nodisp", "-autoexit", "-loglevel", "quiet"] },
        { command: "afplay", args: [] },
        { command: "paplay", args: [] },
        { command: "aplay", args: ["-q"] }
    ];
    for (const candidate of candidates) {
        const found = spawnSync("which", [candidate.command]);
        if (found.status === 0) {
            return candidate;
        }
    }
    return null;
}

function playFile(filePath) {
    if (process.platform === "win32") {
        const ps = `(New-Object Media.SoundPlayer '${filePath}').PlaySync();`;
        spawn("powershell", ["-NoProfile", "-Command", ps], { detached: true, stdio: "ignore" }).unref();
        return true;
    }
    const player = resolvePlayer();
    if (!player) {
        return false;
    }
    spawn(player.command, [...player.args, filePath], { detached: true, stdio: "ignore" }).unref();
    return true;
}

async function play(script) {
    if (!script.trim()) {
        console.log("nothing to play yet — add some statements first.");
        return;
    }
    const wav = await renderToWav(script);
    const outPath = path.join(os.tmpdir(), `eliane-repl-${Date.now()}.wav`);
    fs.writeFileSync(outPath, wav);
    const playing = playFile(outPath);
    if (playing) {
        console.log(`playing (${wav.length} bytes) -> ${outPath}`);
    } else {
        console.log(`rendered to ${outPath} — no audio player found (set ELIANE_PLAYER to one).`);
    }
}

async function renderTo(script, file) {
    if (!file) {
        console.log("usage: :render <file.wav>");
        return;
    }
    if (!script.trim()) {
        console.log("nothing to render yet.");
        return;
    }
    const wav = await renderToWav(script);
    const outPath = path.resolve(file);
    fs.writeFileSync(outPath, wav);
    console.log(`wrote ${wav.length} bytes -> ${outPath}`);
}

function start() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "éliane> " });
    const state = { script: "" };

    async function handle(raw) {
        const line = raw.trim();
        try {
            if (line === "") {
                return; // ignore blank lines
            }
            if (line.startsWith(":")) {
                const [cmd, ...rest] = line.slice(1).split(/\s+/);
                if (cmd === "quit" || cmd === "exit") {
                    rl.close();
                    return;
                } else if (cmd === "help") {
                    console.log(META_HELP);
                } else if (cmd === "show") {
                    console.log(state.script.trim() || "(empty)");
                } else if (cmd === "clear") {
                    state.script = "";
                    console.log("cleared.");
                } else if (cmd === "play") {
                    await play(state.script);
                } else if (cmd === "render") {
                    await renderTo(state.script, rest[0]);
                } else {
                    console.log(`unknown command ':${cmd}' — type :help.`);
                }
            } else {
                // append, then validate by compiling; roll back if it breaks
                const candidate = state.script + (state.script.endsWith("\n") || state.script === "" ? "" : "\n") + line;
                try {
                    const compiled = compile(candidate);
                    state.script = candidate;
                    console.log(`ok (${compiled.event_count} event${compiled.event_count === 1 ? "" : "s"})`);
                } catch (error) {
                    console.log(`error: ${error.message || error} — line ignored.`);
                }
            }
        } catch (error) {
            console.log(`error: ${error.message || error}`);
        }
    }

    console.log("éliane REPL — type :help for commands, :quit to exit.");
    rl.prompt();

    // serialize async line handling so piped/scripted input drains in order
    let chain = Promise.resolve();
    rl.on("line", (raw) => {
        chain = chain.then(() => handle(raw)).then(() => rl.prompt());
    });

    rl.on("close", () => {
        chain.then(() => {
            console.log("bye.");
            process.exit(0);
        });
    });
}

start();

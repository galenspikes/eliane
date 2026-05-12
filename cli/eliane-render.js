#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const WavEncoder = require("wav-encoder");
const { compile } = require("../core/compile");
const { planTimeline } = require("../core/runtime/plan-timeline");
const { renderOfflineSequence } = require("../core/audio/node-offline-adapter");

function usage() {
    console.error(
`Usage:
  node cli/eliane-render.js <input-file|-> --out <output.wav> [--sample-rate 48000] [--channels 2] [--tail 2]

Examples:
  node cli/eliane-render.js piece.eliane --out piece.wav
  node cli/eliane-render.js piece.eliane --out piece.wav --sample-rate 44100 --tail 4
  echo 'pulse 60; simple_wave frequency: 220; wait 2;' | node cli/eliane-render.js - --out test.wav`
    );
}

function parseArgs(argv) {
    const args = {
        input: null,
        out: null,
        sampleRate: 48000,
        channels: 2,
        tailSeconds: 2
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
        if (token === "--sample-rate") {
            args.sampleRate = Number(argv[++i]);
            continue;
        }
        if (token === "--channels") {
            args.channels = Number(argv[++i]);
            continue;
        }
        if (token === "--tail") {
            args.tailSeconds = Number(argv[++i]);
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
    if (!args.out) {
        throw new Error("Missing output path. Use --out <output.wav>.");
    }
    if (!Number.isFinite(args.sampleRate) || args.sampleRate <= 0) {
        throw new Error("Invalid sample rate.");
    }
    if (!Number.isFinite(args.channels) || args.channels < 1 || args.channels > 2) {
        throw new Error("Invalid channels. Supported values: 1 or 2.");
    }
    if (!Number.isFinite(args.tailSeconds) || args.tailSeconds < 0) {
        throw new Error("Invalid tail seconds.");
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

async function writeWaveFile(audioBuffer, outputPath) {
    const channelData = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
        channelData.push(audioBuffer.getChannelData(i));
    }

    const wavData = await WavEncoder.encode({
        sampleRate: audioBuffer.sampleRate,
        channelData
    });
    fs.writeFileSync(outputPath, Buffer.from(wavData));
}

async function main() {
    try {
        const args = parseArgs(process.argv.slice(2));
        const source = readInput(args.input);
        const compiled = compile(source);
        const planned = planTimeline(compiled.sequence, { tailSeconds: args.tailSeconds });

        const { rendered } = await renderOfflineSequence(compiled.sequence, {
            sampleRate: args.sampleRate,
            channels: args.channels,
            tailSeconds: args.tailSeconds,
            repoRoot: path.join(__dirname, "..")
        });

        const outPath = path.resolve(args.out);
        await writeWaveFile(rendered, outPath);
        console.log(`Wrote WAV to ${outPath}`);
        console.log(`Events: ${compiled.event_count}`);
        console.log(`Planned duration (s): ${planned.totalSeconds.toFixed(3)}`);
        console.log(`Rendered duration (s): ${(rendered.length / rendered.sampleRate).toFixed(3)}`);
    } catch (error) {
        console.error(error.message || String(error));
        usage();
        process.exit(1);
    }
}

main();

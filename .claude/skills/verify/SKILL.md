---
name: verify
description: Verify éliane changes end-to-end by driving the browser UI in headless Chromium and/or the Node CLI surfaces.
---

# Verifying éliane changes

## Surfaces

- **Browser UI** (`/ui/index.html`): the main surface — playback scheduling,
  transport, meters, position display all live here.
- **CLI**: `node cli/eliane.js compile -` (stdin) and `npm run render -- <file> --out out.wav`.
- **Library**: `require("./engine")` — `compile()`, `renderToWav()`.

## Driving the browser UI headlessly

Chromium lives at `/opt/pw-browsers/chromium` (or set `CHROMIUM_PATH`). Install
the driver once per session: `npm i --no-save playwright-core`.

Launch args that matter: `--no-sandbox --autoplay-policy=no-user-gesture-required`
(AudioContext starts without a gesture; audio renders silently, timing still real).

Serve the **repo root** (not `ui/`) — `python3 -m http.server <port>` or the tiny
static server inside `scripts/measure-drift.js`. Then open `http://127.0.0.1:<port>/ui/`.

Recipe:

1. Wait for samples to load: `.info p` text starts with `"Welcome"`.
2. Observe event dispatch by wrapping an instrument in `page.evaluate`:
   `const orig = functions.simpleWave; functions.simpleWave = function(...a){ window.__fired.push(performance.now()); return orig.apply(this,a); }`.
   Top-level `let`/`function` globals from the UI scripts (`sequence`, `functions`,
   `runtime`, `currentEventIndex`...) are reachable from `page.evaluate`.
3. A known-grid test score (pulse 60 makes `wait` read as seconds):
   `pulse 60;\nrepeat 10{\n simple_wave frequency: 220, amplitude: 0.2, release: 0.2;\n wait 0.25;\n}`
4. Transport: `page.click(".play")` / `page.click(".stop")`. Note play defers
   `sequenceStart` by 250ms (AudioContext wake-up).
5. Timing verdicts: `node scripts/measure-drift.js` is the canonical check
   (grid deviation stats + pass/fail).

## Gotchas

- `favicon.ico` 404s in the console — pre-existing noise, ignore.
- Loading all sample WAVs over `python3 -m http.server` can drop a connection
  (`ERR_CONNECTION_RESET`); harmless for timing checks.
- The stop button lets already-scheduled audio ring out by design; assert on
  dispatch counts, not on silence.

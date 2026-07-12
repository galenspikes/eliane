# CLAUDE.md

Guidance for working in this repository.

## What this is

**éliane** is a code-based function sequencer for electronic music: a tiny language
whose statements schedule instrument function calls. This repo is the **engine** —
the language, the instruments, the browser UI, the CLIs, and an embeddable library.
(The Éliane Radigue research corpus is being handed off to a separate `eliane-radigue`
repo — `scripts/extract-research.sh` prepares the split; it currently still lives in `research/`.)

## Layout

```
engine/                 # the engine — consumable independently of the browser
  index.js              # public library API (compile, renderToBuffer, renderToWav, planTimeline)
  compile.js            # Node compiler: runs the interpreter in a vm context
  shared/
    interpreter.js      # the language: lexer / giveMeMyAST / transformer  (KEPT VERBATIM)
    functions_register.js # the instruments (bodies KEPT VERBATIM; new ones may be appended)
    timeline.js         # buildTimeline / planTimeline (UMD: Node + window)
    audio-helpers.js    # createAudioHelpers factory (UMD: Node + window)
    core-utilities.js   # a_z_rotate registration (UMD: Node + window)
    load-shared.js      # the single vm-loader for interpreter + functions_register
    wav-encode.js       # AudioBuffer -> WAV buffer
  audio/
    node-offline-adapter.js # offline render via web-audio-engine
    node-constructors.js    # web-audio-engine node shims
  runtime/browser-runtime.js # drift-correcting playback scheduler (UMD: Node + window)
ui/                     # browser app glue (non-engine)
  index.html            # loads engine/shared scripts + ui/js via <script>
  js/                   # globals, context_utilities (audio init + meters), compile-browser, examples, app
  css/
cli/
  eliane.js             # dispatcher: eliane <compile|render|repl>
  eliane-compile.js, eliane-render.js, eliane-repl.js
desktop/                # Electron shell: packaging only, no engine/UI fork (own package.json)
  main.js               # opens a BrowserWindow onto the same local server npm start uses
  resolve-serve-path.js # dev-vs-packaged path resolution, split out to be unit-testable
samples/                # WAV sample banks (needed by the Node renderer + playSample)
tests/                  # node:test
ETHOS.md                # the project ethic, as numbered principles (E1-E8)
ROADMAP.md              # user stories + phased roadmap; items cite ethos principles
```

## The one rule that matters

`engine/shared/interpreter.js` and `engine/shared/functions_register.js` are **plain
global-defining scripts**, loaded two ways from the same files:

- **Browser:** via `<script>` tags in `ui/index.html`.
- **Node:** via `vm.runInContext` (see `engine/shared/load-shared.js`).

They resolve a handful of ambient symbols (`context`, the audio helpers, `sequence`,
`functions`, native node constructors, ...) from whatever scope they're loaded into.

**Do not add `require`/`import`/`module.exports` to these two files, and don't rewrite
their bodies.** To change shared behavior, edit the small modules they depend on
(`timeline.js`, `audio-helpers.js`, `core-utilities.js`) — those are single-sourced and
loaded as UMD (CommonJS in Node, `window.eliane*` in the browser). This is the
deliberate design that keeps the browser and Node paths from drifting.

## Common commands

```bash
npm install
npm start                # zero-dependency local server + opens /ui/
npm test                 # node:test
npm run lint             # eslint (warnings ok; errors fail CI)
npm run render -- <file> --out out.wav
npm run repl             # interactive REPL
node cli/eliane.js compile -   # via stdin
npm run measure-drift    # scheduler accuracy check in headless Chromium (needs playwright-core, see script header)

# Browser UI: serve the repo root and open /ui/index.html
python3 -m http.server   # then visit http://localhost:8000/ui/
```

The library API:

```js
const eliane = require("./engine");
eliane.compile("pulse 60; simple_wave frequency: 220; wait 1;").event_count;
await eliane.renderToWav("pulse 60; simple_wave frequency: 220; wait 1;"); // -> Buffer
```

## Notes

- The browser UI lives at `/ui/index.html`; relative asset paths reach the repo root via
  `../` (e.g. samples). If publishing via GitHub Pages, point Pages at the repo root and
  link to `/ui/`.
- `web-audio-engine` (the Node offline backend) is old/unmaintained; stereo pan is a
  passthrough there, so rendered placement can differ from the browser.
- Adding an instrument: add a function to `functions_register.js` following the
  `name(nextEvent, { args = defaults }, bpm)` convention and call `nextFunction(nextEvent)`
  to keep the sequence going; it becomes available to both browser and Node automatically.
```

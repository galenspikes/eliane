# roadmap

This roadmap is built backwards from **user stories**, and every item cites the
[ETHOS.md](./ETHOS.md) principles it serves (noted as **E1**–**E8**). If an item
can't cite a story and a principle, it doesn't belong here.

Status legend: ✅ done · 🔨 in progress · ⬜ planned · 💭 open question

## who we build for

Two personas, drawn from how *éliane* is actually used:

**The composer** — writes long-form electronic pieces in *éliane* as a daily
creative practice. Cares about micro-variation, slow unfolding, and trusting
that a 20-minute score plays back exactly as written. Works alone, iterates
constantly, renders finished pieces to WAV.

**The performer** — runs *éliane* live, in front of people. Cares about
starting, stopping, and relaunching *right now* without reloading the page,
about timing that survives a busy laptop, and about knowing where the piece is.

(Students and teachers remain welcome — principles E2/E5 protect them on every
item — but these two personas set the priorities.)

## user stories

### the composer

- **C1 — Faithful long-form playback.** *As a composer, when I write a slow
  20-minute piece, every event lands at its scored time, so beat-fields and
  layered entrances stay aligned from the first minute to the last.*
- **C2 — Fearless iteration.** *As a composer, I can stop playback instantly
  and safely, tweak one number, and hear the piece again — dozens of times an
  hour — without the environment degrading or the page reloading.*
- **C3 — Score logic that reads naturally.** *As a composer, I can write
  compound conditions and concise conditional values (ternary) so structural
  decisions in the score don't need contorted workarounds.*
- **C4 — What I heard is what I render.** *As a composer, the WAV I render in
  Node is the piece I heard in the browser, and where it can't be (documented
  engine caveats), I'm told exactly how it differs.*
- **C5 — Scores are keepable.** *As a composer, I can save, name, and reload
  score drafts, so the browser is a studio and not a scratchpad that forgets.*
- **C6 — My own instruments.** *As a composer, I can register my own instrument
  functions (or replace all of them) without forking the UI or the engine.*
- **C7 — Scores are shareable.** *As a composer (or teacher), I can send a piece as
  a link that opens éliane with the score already in the editor.*
- **C8 — Voices with character.** *As a composer, I want instrument voices with
  analog-style behavior — real ADSR decay and sustain levels, resonant filter
  movement, sample & hold, saturation — so patches feel alive rather than clinical.*

### the performer

- **P1 — Instant, clean restart.** *As a performer, pressing play while a piece
  is running cleanly replaces it — no doubled sequences, no corrupted state.*
- **P2 — Stop always works.** *As a performer, stop halts the sequence
  immediately and never requires a page reload, mid-set.*
- **P3 — Timing survives a busy machine.** *As a performer, when the browser
  hiccups (GC pause, meter redraw, backgrounded tab), the piece recovers to the
  grid instead of drifting ever later.*
- **P4 — I can see where I am.** *As a performer, I can see the current
  position in the running sequence and what's coming next.*
- **P5 — Seamless next piece.** *As a performer, I can prepare the next script
  while one is playing and transition without dead air.*

## phases

### phase 0 — trustworthy time

The "Late 2024 update" in the README is the origin story of this phase: timing
issues from sequencer overhead were demoralizing enough to stall the project.
Fixing time is the highest-leverage act available and everything later builds
on it.

| status | item | stories | ethos |
|---|---|---|---|
| ✅ | Drift-corrected scheduler: dispatch against an absolute time origin so per-event lateness never accumulates | C1, P3 | E1 |
| ✅ | A real `stop()` on the runtime: tracked timers, no more clearing every timeout in the page | C2, P2 | E1, E7 |
| ✅ | Clean restart: `start()` while playing replaces the run instead of corrupting shared state | P1, C2 | E1 |
| ✅ | Scheduler unit tests with a virtual clock (Node, no browser needed) | C1, P3 | E4 |
| ✅ | Measure & publish: `npm run measure-drift` plays a known grid in headless Chromium and reports deviation + drift trend | C1, P3 | E1, E6 |

### phase 1 — the performance surface

Make the browser UI trustworthy as an instrument, not just a demo page.

| status | item | stories | ethos |
|---|---|---|---|
| ✅ | Playback position indicator driven by the timeline (bar + elapsed/total + event counter) | P4 | E1, E8 |
| ✅ | Save/load named scores in localStorage (file export/import still ⬜) | C5 | E8 |
| ✅ | Keyboard shortcuts: ctrl/cmd+enter plays (and restarts), esc stops | P1, P2 | E8 |
| ✅ | Master volume + safety limiter on the monitoring path (renders stay unprocessed) | C2, P2 | E5, E8 |
| ⬜ | REPL `:load <file>` / `:save <file>` so terminal sketches are keepable too | C5 | E8 |
| ✅ | Bundled examples in a UI dropdown (10: fm castle, five odyssey/drone patches, overtone field, three composed pieces) | C2 | E7, E8 |
| ✅ | `npm start`: zero-dependency local server that opens the studio (clone → install → play) | C2 | E7, E8 |
| ⬜ | Stop behavior options: hard stop vs. let-ring (current behavior lets scheduled audio ring out — keep it, name it) | P2 | E5, E8 |
| 💭 | "On deck" script slot for transitions between pieces | P5 | E8 |

### phase 2 — language ergonomics

The features the README promises "in the not so distant future". Each must pass
the E2 smallness test: concept-cost weighed explicitly, syntax stays teachable.

| status | item | stories | ethos |
|---|---|---|---|
| ⬜ | Compound conditions (`and` / `or` in `if`) | C3 | E2, E5 |
| ⬜ | Ternary/conditional values in assignments | C3 | E2 |
| ⬜ | Parse errors with line numbers, in the score's vocabulary | C2 | E5 |
| ⬜ | Syntax highlighting in the UI textarea (or a minimal editor component) | C2 | E5, E8 |

Changes here touch `engine/shared/interpreter.js`. That file is deliberately
kept verbatim across browser/Node — language work must preserve that loading
discipline (E4) and land with interpreter tests first.

### ongoing — the instruments

Voice craft never finishes; it runs alongside every phase. New instruments are
**added** to the register (the documented extension path) — existing bodies stay
verbatim.

| status | item | stories | ethos |
|---|---|---|---|
| ✅ | `odyssey_voice`: ARP Odyssey style duophonic voice — exponential ADSR with sustain level, 12dB resonant filter + contour, S&H, LFO, ring mod, noise, drive | C8 | E3, E8 |
| ✅ | `overtone_drone` (from PR #3): understated fundamental + beating harmonic pairs, built from the research corpus — the first Radigue sound-bridge instrument | C8, C1 | E6, E8 |
| ✅ | `beating_drone` (PR #2 brainstorm): two sines with the **beat rate in Hz as a first-class parameter** — the most Radigue primitive there is | C8, C1 | E6, E8 |
| ✅ | `adnos_voice`: journey pairs (cutoff→cutoffto over minutes, frequency/detune/q/pan drift) — directional evolution inside one note; subsumes `drift_drone`. Plan: `docs/space-and-journeys-plan.md` | C8, C1 | E1, E6, E8 |
| ⬜ | `resonant_bed` (PR #2 brainstorm): noise/low osc through a high-Q bandpass swept near self-oscillation — operating near instability | C8 | E6, E8 |
| ⬜ | Pulse width + PWM oscillator (two-saw or PeriodicWave trick — Web Audio has no native pulse) | C8 | E3, E8 |
| ⬜ | A 24dB/octave ladder-style option (cascaded biquads) for later-Odyssey/2500 filter territory | C8 | E8 |
| ⬜ | Pink noise alongside the white noise helper | C8 | E8 |
| ✅ | `the_room`: score-declared shared reverb reaching all three homes (Schroeder network — the Node backend's ConvolverNode was found to be a silent stub by spike, ruled out). Plan: `docs/space-and-journeys-plan.md` | C8, C1 | E4, E6, E8 |

Étude scores tied to specific corpus claims (beating fields, infinitesimal drift,
long-form continuity, feedback homage) belong in the `eliane-radigue` repo once the
research hand-off happens — see `docs/research-handoff.md` (from PR #2).

### phase 3 — deeper time & parity

| status | item | stories | ethos |
|---|---|---|---|
| 💭 | Look-ahead scheduling: give instruments a scheduled `when` (audio-clock time) instead of "now". Requires evolving the instrument convention — an explicit, ethos-reviewed change to `functions_register.js` | C1, P3 | E1, E3 |
| ✅ | Render WAV from the browser: OfflineAudioContext suspend/resume dispatch, shared render-plan + wav-encode modules, real stereo pan | C4, C2 | E1, E4, E8 |
| ⬜ | Make `simple_sequence` sub-events land in offline renders (they use real-time timers today, in Node and browser alike) | C4 | E1, E4 |
| ✅ | Fixed a render crash (both backends) on any score with 2+ distinct dispatch times — suspends are now chained instead of all armed up front | C4 | E1, E4 |
| ✅ | `the_room`'s reverb feedback gain capped defensively after finding it could drive loud/dense passages to non-finite output; both renderers detect and fail loudly on any residual non-finite output rather than silently corrupting the WAV (Node: confirmed via real NaN; browser: appears to self-silence internally, so this is a partial mitigation, not a full fix — documented in the README) | C4, C1 | E1, E4, E5 |
| ⬜ | Replace/repair the unmaintained `web-audio-engine` Node backend — every bug found in this phase (pan passthrough, the suspend crash, the reverb instability) traced back to this shim, never to real Web Audio; raised from 💭 to a real item since the pattern is now too consistent to call a one-off. Candidates: a better-maintained pure-JS Web Audio implementation, or driving a real headless browser (Playwright) for offline rendering instead of an emulation | C4 | E4 |
| ⬜ | Cross-browser behavior test page for the known synthesis inconsistencies | C1 | E4, E5 |
| 💭 | The old SuperCollider-as-engine idea: revisit only if Web Audio parity proves impossible | C4 | E6 (honesty about limits) |
| 🔨 | Desktop packaging (`desktop/`, Electron): a thin shell opens a window onto the same local server `npm start` uses — no engine/UI fork, pure distribution convenience. `npm start` (unpackaged) works reliably today — that's the practical way to use the desktop app for now. The packaged installer (`npm run dist` → `.dmg`) does not launch yet: several real bugs found and fixed via real-device testing (`resolve-serve-path.js` excluded from `app.asar`; a SIGTRAP traced to `productName` containing an accented character, since electron-builder renames the executable to the product name — fixed by keeping `productName` ASCII and restoring the accented display name via `CFBundleDisplayName`; a dyld "different Team IDs" crash from inconsistent ad-hoc signing across nested frameworks — fixed with a uniform `codesign --deep --force` pass), but a further SIGTRAP remains in the packaged build specifically (Electron 43.1.0, Apple Silicon, macOS 26.6) that couldn't be diagnosed further without local reproduction. Paused pending either a reproducible environment or a tester on similar hardware. | — | E7, E8 |

### phase 4 — ecosystem

| status | item | stories | ethos |
|---|---|---|---|
| ⬜ | First-class instrument registration API for library users (document + test the extension path) | C6 | E3, E7 |
| ⬜ | Integrate/link the example-scores corpus ([construye-un-castillo](https://github.com/jgms/construye-un-castillo)) into the UI examples | C2 | E7, E8 |
| ⬜ | Publishable docs site (the README is already the manual; give it a home) | all | E5, E7 |
| ⬜ | Share a score as a URL (encode the score in the location hash; no backend) | C7 | E7, E8 |
| ⬜ | Finish the Radigue research hand-off (runbook: `docs/research-handoff.md`): create `eliane-radigue`, extract, remove `research/` — Pages already excludes it from the public site | — | E6 |

## how to use this document

- Work top-down: a phase isn't "done" when its table is checked, it's done when
  its *stories* hold up in practice.
- New ideas enter as a story first. If no persona wants it, it waits.
- Anything marked 💭 needs a design conversation (and possibly an ETHOS.md
  amendment) before code.

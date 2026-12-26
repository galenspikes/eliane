# Design plan: the room (reverb) and parameter journeys

Two features from the roadmap's instrument lane, planned together because they
share a goal: éliane pieces that *breathe over minutes*, not just seconds.
Both were 💭 items requiring a design conversation — this document is it.

Spikes run (2026-07-12): the Node backend (`web-audio-engine`) exposes
`createConvolver`, but a click-through-impulse test showed it renders silence —
the node exists but doesn't convolve. Convolution is ruled out; `the_room`
(built the same day) uses the Schroeder-network fallback from the start. The
other spike held: instance-level `destination` shadowing works in all three
homes, confirmed both in isolation and by `the_room` actually shipping.

---

## Part 1 — the room (shared reverb)

**Story:** C8/C1 · **Ethos:** E4 (one source, three homes), E6 (space as a
compositional dimension — Radigue's sources document spatialization as central to the
ARP era), E8.

### The problem

Every voice plays bone-dry against silence. For drone work, space is half the
genre. Reverb must reach **all three homes** — browser live playback, browser
offline render, Node render — or C4's "what I heard is what I render" breaks.

### Status: ✅ shipped

Built as designed below, with the convolver branch dropped per the spike
above. `createSpace` lives in `engine/shared/audio-helpers.js` (Schroeder:
4 parallel damped combs + 2 series allpasses); `the_room` is registered in
`engine/shared/functions_register.js`; `render-plan.js` extends renders to
cover the tail; destination-shadowing is wired into all three homes, with an
explicit reset at the start of each new browser play so a room from one score
never leaks into the next (a real bug caught during browser verification, not
a hypothetical). Tests: `tests/the-room.test.js` (rendered dry-vs-wet tail
energy, mix:0 bypass, replace-on-second-call, validation), `tests/audio-helpers.test.js`
(createSpace structural checks), `tests/render-plan.test.js` (room-tail-aware
duration). "a lake of tones" now runs through a room in the examples.

### Architecture: a score-declared space, not an instrument parameter

A new score-level instrument, **`the_room`**, declared once at the top of a
piece:

```
the_room size: 0.8, mix: 0.3, damp: 0.5;
```

When dispatched it builds a reverb bus and **re-shadows `context.destination`**
so every voice dispatched after it flows dry+wet through the space. This is the
same instance-property trick the master limiter already uses in the browser —
now applied in all three homes:

- **Browser live:** extend the existing master-chain wiring (room sits before
  the volume/limiter pair, which stay monitoring-only).
- **Browser offline:** the render registry factory already injects `context`;
  shadow it there the same way.
- **Node render:** the vm sandbox's context — shadowing verified by spike.

Why this beats the alternatives:

- *Per-instrument `reverb:` params* can't reach the 22 kept-verbatim
  instruments. `the_room` gives **every existing instrument** space without
  touching one line of them (E3, E7).
- *Master-chain-only reverb (browser)* would be monitoring-only and never
  render. `the_room` is part of the score, so it renders identically in all
  three homes (C4/E4).

Semantics: calling `the_room` again replaces the space (last call wins);
`mix: 0` is bypass; pieces without it are unchanged. The reverb tail rings out
after stop — consistent with the existing let-ring stop semantics.

### The reverb itself

A shared **`createSpace(context, {size, mix, damp})`** factory in
`engine/shared/audio-helpers.js` (single-sourced, editable). Two candidate
guts, decided by a listening/validation step:

1. **ConvolverNode + generated impulse response** (exponentially decaying
   stereo noise, length ≈ `size * 8s`, lowpassed per `damp`). Preferred if the
   Node backend's convolver actually convolves (support exists per spike;
   output correctness still needs a listening test — some backends stub nodes).
2. **Fallback: Schroeder network from primitives** (4 parallel comb filters +
   2 series allpasses, built from Delay/Gain/Biquad — all proven in all three
   homes). Slightly less lush, completely portable.

Params (all numbers, house style): `size` 0..1 (tail length), `mix` 0..1
(dry/wet), `damp` 0..1 (high-frequency decay).

### Work items

1. Validate the Node convolver by rendering a click through a known IR; pick
   guts (convolver vs Schroeder) accordingly.
2. `createSpace` in audio-helpers (+ unit tests: tail exists after source
   stops, mix 0 ≈ dry).
3. `the_room` instrument appended to the register; destination re-shadowing in
   the three homes (browser wiring, render-browser registry, node adapter).
4. `render-plan.js`: pieces with `the_room` get extra tail seconds
   (`size`-scaled) so renders never clip the decay.
5. Tests: Node render with/without `the_room` (post-note energy proves the
   tail); browser render comparison; regression that scores *without* it are
   byte-identical to before.
6. README (`the_room` section + browser-app note), example update (give
   "a lake of tones" a room), ROADMAP ✅.

---

## Part 2 — parameter journeys (`adnos_voice`)

**Story:** C8/C1 · **Ethos:** E1, E6 (named for *Adnos*, the ARP 2500
masterwork — infinitesimal change over long spans), E8.

### Status: ✅ shipped

Built as designed below, including `beating_drone`. One design question the
plan left open got settled during implementation: a pan journey on the Node
renderer would hit `panner.pan === undefined` (Node's stereo pan is a
passthrough gain, no real `pan` AudioParam) — resolved as proposed, a silent
no-op there, confirmed working for real in a browser render (L-dominant early,
R-dominant late, decoded from the actual downloaded WAV) while Node correctly
does nothing.

Two real bugs surfaced during verification, both addressed, both
regression-tested (`tests/the-room.test.js`): the suspend-scheduling in
BOTH renderers fired every `context.suspend()` call up front; the Node
backend only tolerates one pending suspend at a time and crashed outright
(pre-existing, unrelated to adnos_voice, just never previously exercised —
no earlier score needed 2+ distinct dispatch times). Fixed in both
`engine/audio/node-offline-adapter.js` and `ui/js/render-browser.js` by
chaining suspends so only one is ever pending.

Separately, and initially misdiagnosed as Node-only: `the_room`'s feedback
delay loops can drive samples to non-finite values under sufficiently
loud/dense passages. The first (wrong) theory was "web-audio-engine-only,
duration-triggered" — a single quiet voice stayed stable for 100+ seconds in
both backends, so a long single-voice Node render was used as the reproducer
and it did fail there. But a two-voice, moderate-amplitude case then broke
the *browser* render too, disproving the Node-only theory; the real driver
turned out to be combined signal energy into the comb filters, not raw
duration. The comb feedback gain is now capped (`Math.min(0.7, ...)` in
`createSpace`, engine/shared/audio-helpers.js) — confirmed by re-verifying
every real example this session shipped (including `piece: a lake of tones`,
which uses `the_room` across twelve entrances and had never actually been
render-and-decoded after gaining a room, only smoke-tested via live
playback — a gap this investigation closed). An intentionally extreme stress
score (12 very loud simultaneous notes into max reverb size) still breaks
even with the cap, so this is a capped, not eliminated, risk: both renderers
now detect and fail loudly on any residual non-finite Node output; the
browser appears to silently zero the corruption internally rather than
exposing detectable NaN, so its guard is defense-in-depth, not a guarantee —
documented honestly as a headless parity caveat in the README rather than
claimed as fully solved.

Test coverage (`tests/adnos-voice.test.js`, `tests/beating-drone.test.js`):
cutoff journey brightness (measured right up against the ramp's end, not
partway through it — the exponential curve is still mid-sweep at "reasonable
sounding" sample points, an early miscalibration this session's iteration
caught and fixed), frequency journey via zero-crossing rate, a Nyquist-clamp
regression (an adnos-specific instability I introduced and caught the same
way `odyssey_voice` already guards against), the detune journey (scoped down
to "diverges from a static render" after two acoustic proxy metrics — envelope
variance, peak counting — turned out to alias once the beat period passed
below the measurement window, since detune's cents ramp linearly but the beat
rate it produces is a roughly exponential function of cents), full-panel
smoke, and validation.

### The problem

No voice can evolve *directionally* inside a note beyond attack/release: you
can't say "open your filter over the next three minutes." Today's workaround
is layered re-entrances.

### Key insight: no engine change needed

Web Audio AudioParams accept ramps of any length **scheduled at note start**.
A 3-minute exponential cutoff ramp is one `exponentialRampToValueAtTime` call
at dispatch. Directional evolution is purely an *instrument design* problem —
solvable via the documented extension path, zero changes to the language or
the kept-verbatim files.

### The voice

`adnos_voice`: 2 beating sine/triangle pairs + a resonant filter, where the
core parameters come in **journey pairs** — a starting value and an optional
`...to` destination reached over the note's attack+sustain, then held through
release:

| journey | what it does |
|---|---|
| `frequency` → `frequencyto` | microtonal drift (subsumes the `drift_drone` roadmap idea) |
| `detune` → `detuneto` | beating that slows down / speeds up over minutes |
| `cutoff` → `cutoffto` | "open your filter over the next three minutes" |
| `q` → `qto` | approach self-oscillation (near-instability, a Radigue theme) |
| `pan` → `panto` | spatial drift (browser/real-pan homes) |

Plus: `wave` (0 sine / 1 triangle), `curve` (0 linear / 1 exponential ramps),
long-form defaults (attack 20, sustain 60, release 30 pulses), house
amplitude/delay params. `...to` = 0 means "no journey" (matches the
`frequencytwo: 0` convention).

Also in scope, because it's an hour of work and completes the PR #2 set:
**`beating_drone`** — two sines, `beat` **in Hz** as the first-class parameter
(`frequency ± beat/2`). The teaching primitive.

### Work items

1. `adnos_voice` appended to the register: journey scheduling with strictly
   increasing ramp timelines (reuse the odyssey_voice cumulative-timeline
   pattern), validations in house style.
2. `beating_drone` (tiny).
3. Tests, verified by *rendered behavior* not assertions on code: cutoff
   journey → brightness(last third) ≫ brightness(first third); frequency
   journey → zero-crossing rate shifts; pan journey → L/R energy crosses over
   (browser harness); full-panel smoke; validation messages.
4. A composed study — `piece: adnos study` (~5 min) using `the_room` +
   `adnos_voice` journeys, replacing layered re-entrances with true
   single-voice evolution. Render, measure the arc, ship in the dropdown.
5. README section, ROADMAP: mark journeys ✅, `drift_drone` row folded in
   (subsumed), `resonant_bed` stays (the q-journey covers part of it; the
   noise-bed variant remains open).

---

## Order and estimate

**Room first, journeys second** — the room upgrades all ten existing examples
the moment it lands, and the adnos study wants to be born into a space. Each
part is roughly one working session. Decision points for the maintainer before
code: the two instrument names (`the_room`, `adnos_voice`), and whether pan
journeys should throw or no-op in the Node renderer where pan is passthrough
(proposed: no-op silently, documented — consistent with the existing caveat).

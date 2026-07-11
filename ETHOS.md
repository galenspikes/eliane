# the éliane ethos

*éliane* has always had an ethic. It shows up in the README's insistence on
"separating the sound design from the sequencing", in the decision to treat the
language's limitations as creative opportunities, in the naming of the project
after [Éliane Radigue](https://en.wikipedia.org/wiki/%C3%89liane_Radigue), and in
the engineering rule that the browser and Node must run the very same files. But
it has lived scattered across the README, the research corpus, and the code
comments. This document gathers it in one place and turns it into principles
that future work must answer to.

The voice here is the project's, not any one contributor's. The origins are
[Joaquín Mendoza Sebastián](https://maravillosarealidad.bandcamp.com/)'s: *éliane*
was built to serve his own practice, opened up so students and strangers could
make it their own. Everything below is a distillation of intent already present
in his README and in the Radigue research notes (`research/radigue/analysis.md`),
formalized so the roadmap can be checked against it.

## the three threads

### 1. listening (the Radigue thread)

Radigue's work teaches attention: micro-variation, long-form unfolding, sound
revealing its own inner activity — beating, partials, interference — rather than
having form imposed on it. The research corpus in this repo is careful about the
relationship: *éliane* is **homage plus partial aesthetic overlap, not technical
equivalence**. She composed through long listening cycles and oral transmission;
this is a text language with explicit event dispatch. We do not pretend
otherwise.

What the thread demands of the software:

- **Long-form must be possible.** A piece that unfolds over twenty minutes or
  two hours is a first-class use case, not an edge case. Anything that degrades
  over duration — accumulated timing drift above all — is a violation of the
  project's namesake.
- **Micro-change must be expressible.** Small parameter shifts, slow ramps,
  beat-fields between close frequencies: the instruments and the language
  should keep these easy.
- **Limitations are material.** The language's smallness is not a deficiency
  queue. Constraint is part of the instrument.

### 2. access (the pedagogical thread)

*éliane* was open-sourced "to teach the basics of programming to my youngest
students, and in case it can be of use to anyone." The whole language has five
keywords on purpose. A beginner should be able to hold all of it in their head.

What the thread demands:

- **The language stays learnable in an afternoon.** Every proposed syntax
  addition must justify its concept-cost, not just its convenience.
- **Errors teach.** An error message addresses a person who is learning, tells
  them what went wrong in the score's own vocabulary, and where.
- **Make it your own.** MIT-licensed, hackable, extractable. Writing your own
  instrument is "the very point of *éliane*". The sequencer can drive functions
  that make no sound at all. Nothing should quietly couple the engine to the UI.

### 3. craft (the engineering thread)

The design decisions that keep the first two threads honest:

- **Sound design and sequencing stay separate.** Instruments are plain
  JavaScript functions; the language only sequences them. Neither side leaks
  into the other.
- **One source, two homes.** `interpreter.js` and `functions_register.js` are
  plain global-defining scripts loaded verbatim by both the browser and Node.
  Shared behavior changes go in the small single-sourced modules
  (`timeline.js`, `audio-helpers.js`, `core-utilities.js`). The browser and the
  renderer must not drift apart.
- **Time is the engine's first duty.** A sequencer that keeps bad time is
  lying. Scheduling accuracy is treated as correctness, not polish.

## principles

Distilled and numbered so roadmap items can cite them. A feature that violates
one of these needs to change the ethos first, explicitly — not sneak past it.

1. **Keep faithful time.** Events land when the score says. Drift, jitter
   accumulation, and stop/start unreliability are bugs of the highest severity.
2. **Stay small.** Five keywords is a feature. New syntax must earn its
   concept-cost against what a beginner must now learn.
3. **Separate sound from sequence.** The language never grows sound-design
   semantics; instruments never grow sequencing logic beyond `nextFunction`.
4. **One source, two homes.** Never fork behavior between browser and Node.
   Where parity is impossible (e.g. the old Node pan passthrough), document the
   caveat loudly instead of hiding it.
5. **Errors teach.** Every failure a user can cause should produce a message a
   beginner can act on.
6. **Honor the namesake honestly.** Radigue is an aesthetic compass — attention,
   duration, micro-change — never a marketing claim of equivalence.
7. **Make it your own.** Keep the engine embeddable, the instruments
   replaceable, and the whole thing forkable without archaeology.
8. **Serve the practice.** Features are judged by whether they help someone
   actually sit down and make music — the composer's daily practice and the
   performer's set — not by spec-sheet completeness.

## non-goals

- A fully fledged general-purpose programming language.
- A DAW, or a replacement for dedicated sound-design environments (Pure Data
  remains "the greatest sound design tool there is").
- Feature parity with Sonic Pi or SuperCollider. Influences, not benchmarks.
- Simulating Éliane Radigue's actual working method.

## how this document is used

`ROADMAP.md` traces every planned item to at least one user story and at least
one principle above. When an item can't cite a principle — or collides with a
non-goal — that is the signal to stop and reconsider, in public, before writing
code.

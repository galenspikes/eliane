## what's different in this fork

This is a fork of [jgms/eliane](https://github.com/jgms/eliane) by Joaquín Mendoza Sebastián, who created *éliane*. The language is the same: the interpreter is the original, unchanged. This fork adds:

- **five instruments:** `odyssey_voice`, `overtone_drone`, `beating_drone`, `adnos_voice` and `the_room`
- **in the browser app:** WAV export, a menu of example scores, saved scores, a position display, keyboard shortcuts, and a volume control with a limiter
- **command-line tools** to compile, render to WAV and run a REPL
- **a Node library**
- **a desktop app** (Electron)

The first-person text below ("I", "my") is Joaquín's.

---

As with any other sound producing software, remember to **be careful with your ears**.

You can find an online working version of the original *éliane* [here](https://jgms.github.io/eliane/), and of this fork [here](https://galenspikes.github.io/eliane/ui/). But the real fun starts once you download it and start making your own sounds. For the time being, *éliane* is not available for mobile devices.

If you want to see some code examples you can go [here](https://github.com/jgms/construye-un-castillo), and if you just want to listen to said examples, you can go [here](https://maravillosarealidad.bandcamp.com/album/construye-un-castillo-chalo-abajo).

## quick start

```bash
git clone https://github.com/galenspikes/eliane.git
cd eliane
npm install
npm start   # serves the studio and opens http://localhost:8000/ui/
```

Write a score (or pick one from the examples dropdown), press **play**
(ctrl/cmd + enter), and press **render** to export the piece as a WAV download.
Requires [Node.js](https://nodejs.org) 18 or newer; `ctrl+c` stops the server.

To open a specific browser instead of your system default (Safari in particular
has Web Audio quirks — Firefox and Chrome are the happy path):

```bash
BROWSER=firefox npm start    # or BROWSER="Google Chrome" on macOS; BROWSER=none opens nothing
```

### as a desktop app

If you'd rather have a double-click app than a terminal command and a browser tab,
`desktop/` wraps the exact same studio in Electron — same engine, same UI, no fork:

```bash
cd desktop
npm install       # one-time; downloads Electron itself, so it needs real internet access
npm start         # opens the éliane window directly, no browser tab
npm run dist      # builds a real installer (.dmg / .exe / .AppImage) into desktop/dist/
```

(Or from the repo root: `npm run desktop` / `npm run desktop:dist`, after that one-time
`npm install` inside `desktop/`.) The desktop shell (`desktop/main.js`) does nothing but
open a window onto the same local server `npm start` uses — it never forks the engine or
the UI, so anything that works in the browser works here too.

## what

*éliane* is an environment for programming electronic music, whose main concern is to **separate the sound design from the sequencing**, allowing the creation of, for a lack of a better name, "scripted scores". At its very core it's just a **code based function sequencer** I developed with the aim of making my workflow a little more playful and inspiring.

The instruments/functions included so far are just examples and they are based on my [own practice](https://maravillosarealidad.bandcamp.com/album/nueve-a-os), but you can create your own functions (it is the very point of *éliane*) and add them to (or completely replace) the original ones, in fact, you can extract the interpreter/sequencer and sequence whatever function(s) you want, not necessarily sound producing functions.

*éliane* is named after the great French composer [Éliane Radigue](https://en.wikipedia.org/wiki/%C3%89liane_Radigue).

## why

After so many years of making music using [Pure Data](https://puredata.info/), which I still consider the greatest sound design tool there is, my patches were becoming messier and messier everytime I needed to make (sometimes not so) complex arrangements, I needed something with the simplicity yet the power of the syntax of, say, [Sonic Pi](https://sonic-pi.net/), which heavily influenced *éliane*'s syntax. I just wanted to **separate the sound design from the sequencing**, but in a way that they were easy to integrate.

After exploring a little (tons to learn still, though) the Web Audio API, and seeing that I could implement all (at least at first glance) my usual sound design techniques, I said: why not leave the sound design entirely in the hands of JavaScript and build a simple language on top of it to sequence everything? so, here we are.

**Late 2024 update:** the "at least at first glance" from the paragraph above turned out for the worst as I delved deeper into the Web Audio API, I started developing really simple things that for some reasons behave differently on different browsers, some stuff even not working at all, at first I thought that I was doing something in the wrong way, but they were really **very simple things**, so after a lot of research and tests, I found out that it was a thing related to browser performance (in the case of sound synthesis issues) and the resources consumed by the sequencer (in the case of timing issues, this being **completely my fault**). I must confess I lost the drive, and after thinking about possible solutions (I even thought about using [SuperCollider](https://supercollider.github.io/) as the sound engine, an idea that still rings in my ears from time to time), and some real life stuff getting in the way, I kind of abandoned the project.

**Summer 2025 update:** after receiving a lot of requests for code examples, I began writing silly scripts using the example instruments and suddendly, I was hooked, I was writing music in *éliane* all the time and using its limitations as creative opportunities, so I decided to make said scripts [available for anyone](https://github.com/jgms/construye-un-castillo) that wishes to start experimenting with *éliane*, and added two of the most requested features: sampling and random numbers. 

Although I made *éliane* to address **my very own creative needs**, I decided to make it available online and open source the code in order to use it to teach the basics of programming to my youngest students, and in case it can be of use to anyone. So feel free to download and modify/expand/make it your own. If you find any error (you know how this goes), feel free to get in touch at *joaquinmendozasebastian (at) gmail.com*.

## the browser app

Serve the repo root and open `/ui/` (see *project layout* below for a one-liner). The
editor takes the left of the screen; the panel on the right is the studio:

- the **examples dropdown** (under the docs link) loads a bundled example score into
  the editor — the fastest way to hear what the instruments can do.
- **play** compiles the editor's score and starts it. Pressing play while a piece is
  already running cleanly replaces the run — tweak a number, play again. Shortcut:
  **ctrl/cmd + enter**.
- **stop** halts the sequence immediately; sound that was already scheduled is allowed
  to ring out (that's a deliberate choice, not a bug). Shortcut: **esc**.
- the **position display** under the transport shows a progress bar, the elapsed and
  total scored time, and which event (of how many) just fired.
- **saved scores** keeps named drafts in your browser's localStorage: save the editor's
  content under a name, load it back from the dropdown, delete it when it has served.
  Drafts survive page reloads but live only in that browser — file export/import is on
  the roadmap.
- **render** bounces the score straight to a WAV download, faster than realtime,
  using the same Web Audio engine you just auditioned it on — what you heard is what
  you get, real stereo pan included. If a piece is playing it is stopped first.
  (Heads-up: `simple_sequence` schedules its sub-events with real-time timers, so it
  doesn't survive offline rendering yet — same limitation as the Node renderer.)
- the **volume** slider is the master monitoring level, and a safety **limiter**
  always sits after it — éliane's instruments can easily stack up loud, and your ears
  matter more than dynamics purity. Both are monitoring-only: renders are the
  unprocessed signal, so keep your amplitudes sane.
- the **meters** show the left/right output levels.
- **+ / −** (top left) change the editor's font size.

## the syntax

*éliane*'s syntax is as simple as it gets, it only has **variables**, **function calls** and 5 keywords: **pulse**, **wait**, **repeat**, **if** and **else**. As I said above, it is heavily inspired by [Sonic Pi](https://sonic-pi.net/)'s, but simpler. There are a several things missing: complex/compound conditions/operations and my very much beloved ternary orperator, but I plan to implement them in the not so distant future. I'd also love to add syntax highlighting at some point.

Before we continue, it's important to clarify what *éliane* is not: it **is not a fully fledged programming language** (I don't really know if that's even within my reach), it is just a way to sequence the calling of functions, changing their parameters and declaring global variables along the way, using a very simple syntax. With that out of the way, let's us explain *éliane*'s features one by one.

### variables

Declaring variables is very easy, all you need is a name, all lowercase with no special characters, an equal sign, and a value, which can only be a number, a boolean, an array, a reference to another variable, or an operation (arithmetic/comparison) that yields a number/boolean. Every variable declaration/assignment must end with a semicolon. Arrays can only contain numbers.

Examples:

```
# this is a comment
myvariable = -23.8;
othervariable = myvariable; # whatever
yetanother = true;
andanother = [1,23,-2,0.023,-0.16]; # just to remind you that arrays can only contain numbers
thelastone = myvariable + andanother[2];
```

Something important is that for the time being, it's impossible to make an array reference as the index of other array: one[other[3]], yes, what a drag.

### function calls

Functions are the actual intruments, they all come with default parameters so calling them is as easy as writing its name and end the line with a semicolon, all functions use underscores to separate words:

```
basic_synth;
```

Parameters go after the function name, they all end with a colon before the value, and they are separated with commas:

```
basic_synth frequency: 150;
note = 300;
basic_synth frequency: note, pan: -1;
note = note * 1.5;
basic_synth frequency: note, pan: 1;
```

It's important to notice that the colon is part of the parameter name, as in "frequency:", if it is written "frequency :" it will throw an error.

### random numbers

There's a special variable available called **random**, you can use it as any other variable, but it's meant to be used with a special function called **a_z_rotate**, named after the wonderful sound explorer (and friend) Uge Ortiz AKA [AZ-Rotator](http://www.az-rotator.com/).

This is how it works:

```
# the default value of 'random' is 0 (zero)
random = 200; # you can use it as any other variable
basic_synth frequency: random;

# but it's meant to be used this way
a_z_rotate min: 200, max: 300, integer: 0; # this will assing a random float number between 200 and 300 (inclusive) to the variable 'random'
basic_synth frequency: random;
a_z_rotate min: 200, max: 300; # everytime you use it, the next time you use 'random' it will have a different value
# in the case above, 'random' will be an integer, the 'integer' parameter is 1 (yes) by default, if you want a float, just pass it a 0 (no)
basic_synth frequency: random;
```

### pulse

The **pulse** keyword defines the BPM (beats per minute) of the sequence, the default value is 60.

```
pulse 145;
```

### wait

The **wait** keyword defines the time the sequence have to wait before dispatching the next function, its values are always computed as multiples of the BPM, for example: 1 -> quarter notes, 0.5 -> 8th notes, 0.25 -> 16th notes and so on and so forth.

```
basic_synth frequency: 200;
wait 1;
basic_synth frequency: 300;
wait 0.5;
basic_synth frequency: 400;
wait 0.25;
basic_synth frequency: 500;
```

### repeat

The **repeat** keyword, as its name suggest, defines a block to be repeated, it takes a number as argument.

```
note = 200;
time = 1;

repeat 3{
    basic_synth frequency: note;
    wait time;
    note = note + 100;
    time = time / 2;
}

basic_synth frequency: 500;

# here's a little example using random values

waits = [0.5,1,0.25];

a_z_rotate min: 2, max: 8; # a value for 'random' in order to define the number of repeats

repeat random{
   a_z_rotate min: 500, max: 1000, integer: 0; # a value for 'random' in order to define the frequency
   simple_wave frequency: random;
   a_z_rotate min: 0, max: 2; # a value for 'random' in order to define the index to read from the 'wait' array declared above
   time = waits[random]; # to define the time to wait before the next note
   wait time;
}
```

### if/else

The **if** and **else** keywords work as they do in your favorite programming language, the only difference is that they only support simple conditions, for example: *a != b*, *a > b*; will work, but: *a != b && a + c > b*; won't. I know, I know.

```
something = false;

if something{
    basic_synth frequency: 500;
}

a = 5;
b = 10;

if a > b{
    basic_synth frequency: 600;
}else{
    basic_synth frequency: 300;
}
```

Needless to say, there can't be an **else** without an **if**.

## the included functions

Functions in *éliane* are designed to take only numbers as arguments, that makes very easy expanding its options, because all the "heavy programming" will rest on JavaScript's shoulders, inside the functions we can make whatever we want of those numbers, we can fill an array with samples and use a number as the index to determine which one to play, we can use a number to define its speed, etc. etc. The possibilities are almost endless, as I said above, sound design is separate from sequencing.

Let's go one by one, as you will see, I'll only tell you about its parameters, feel free to play and experiment with them to see what they are about, anyway, they are only examples.

### silly_test_synth

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_wave

Parameters:

- **wave:** a number representing the waveform --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 0.
- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0. 
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_wave_gliss

Parameters:

- **wave:** a number representing the waveform --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 0.
- **start:** a number greater than 0 representing the initial frequency in hertz. Default: 800.
- **end:** a number greater than 0 representing the final frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0. 
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 4.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_wave_ring

Parameters:

- **wave:** a number representing the waveform --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 0.
- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 500.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0. 
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **modfreq:** a number greater than 0 representing the frequency of the modulator in hertz. Default: 150.
- **modwave:** a number representing the waveform of the modulator --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 2.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_wave_lfo

Parameters:

- **wave:** a number representing the waveform --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 0.
- **bottom:** a number greater than 0 representing the bottom frequency in hertz. Default: 400.
- **top:** a number greater than 'bottom' representing the top frequency in hertz. Default: 600.
- **lfo:** a number greater than 0 representing the frequency of the LFO in hertz. Default: 10.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0. 
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_wave_lfo_ring

Parameters:

- **wave:** a number representing the waveform --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 0.
- **bottom:** a number greater than 0 representing the bottom frequency in hertz. Default: 400.
- **top:** a number greater than 'bottom' representing the top frequency in hertz. Default: 600.
- **lfo:** a number greater than 0 representing the frequency of the LFO in hertz. Default: 10.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0. 
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **modfreq:** a number greater than 0 representing the frequency of the modulator in hertz. Default: 500.
- **modwave:** a number representing the waveform of the modulator --> 0 -> sine, 1 -> triangle, 2 -> square, 3 -> sawtooth. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### white_noise

Parameters:

- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### tuned_noise

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 2 representing the amplitude. Default: 2.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### basic_synth

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **detune:** a number representing the amount (in hertz) of detuning of the second oscillator. Default: 1.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **cutoff:** a number greater than 0 representing the cutoff frequency for the low pass filter. Default: 20000.
- **q:** a number between 1 and 25 representing the resonance of the filter. Default: 1.
- **contour:** a number between 0.1 and 1 representing the time (as multiple of the duration) for the filter to go from full open to the cutoff value. Default: 0.8.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### odyssey_voice

An [ARP Odyssey](https://en.wikipedia.org/wiki/ARP_Odyssey) inspired duophonic voice —
two oscillators (sawtooth or square) with detune and portamento, a resonant low pass
filter with an ADSR contour, **sample & hold** on the cutoff, an LFO routable to pitch
and filter, ring modulation, a noise mix and a soft clip drive. The amplitude envelope
is a real exponential ADSR with a decay stage and a **sustain level**, unlike the other
instruments' hold-shaped envelopes. A lucky bit of history: the white face MkI's 4023
filter was a 2-pole 12dB/octave design — exactly what a Web Audio biquad is, so the
filter here is architecturally the real thing. (Not modeled: pulse width/PWM and hard
sync, which Web Audio has no native oscillators for; and later Odysseys' 24dB filter.
Éliane Radigue's own ARP was the 2500 modular, by the way — for that territory, start
with `seven_fm`.)

A little patch to get going:

```
pulse 120;

# a duophonic sci-fi bass with sample & hold burble
repeat 4{
   odyssey_voice frequency: 55, frequencytwo: 82.5, detune: 9, mix: 0.5, sustain: 2, sustainlevel: 0.5, cutoff: 500, q: 8, shrate: 12, shdepth: 350, drive: 0.4, amplitude: 0.6;
   wait 4;
}
```

Parameters:

- **frequency:** a number greater than 0 representing the frequency of the first oscillator in hertz. Default: 110.
- **frequencytwo:** a number greater or equal to 0 representing the frequency of the second oscillator in hertz; when 0 the second oscillator follows 'frequency' (set it for duophony!). Default: 0.
- **detune:** a number between -1200 and 1200 representing the detune of the second oscillator in cents. Default: 8.
- **waveone:** the wave of the first oscillator, 0 (sawtooth) or 1 (square). Default: 0.
- **wavetwo:** the wave of the second oscillator, 0 (sawtooth) or 1 (square). Default: 1.
- **mix:** a number between 0 and 1 representing the oscillator balance, 0 is all first, 1 is all second. Default: 0.5.
- **noise:** a number between 0 and 1 representing the white noise level. Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.05.
- **decay:** a number greater or equal to 0 representing the decay time as a multiple of the BPM. Default: 0.3.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 1.
- **sustainlevel:** a number between 0 and 1 representing the level held during the sustain time. Default: 0.6.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 0.5.
- **glide:** a number greater or equal to 0 representing the portamento time as a multiple of the BPM. Default: 0.
- **glidefrom:** a number greater or equal to 0 representing the frequency in hertz the glide starts from; when 0 there's no glide. Default: 0.
- **cutoff:** a number greater than 0 representing the filter cutoff in hertz. Default: 1200.
- **q:** a number greater than 0 representing the resonance of the filter. Default: 4.
- **contour:** a number between 0 and 8 representing how many octaves the filter envelope opens above the cutoff. Default: 2.
- **lforate:** a number greater or equal to 0 representing the LFO frequency in hertz; when 0 the LFO is off. Default: 0.
- **lfowave:** the wave of the LFO, 0 (sine) or 1 (square, for trills). Default: 0.
- **lfopitch:** a number greater or equal to 0 representing the LFO pitch depth in cents. Default: 0.
- **lfofilter:** a number greater or equal to 0 representing the LFO filter depth in hertz. Default: 0.
- **shrate:** a number between 0 and 50 representing the sample & hold rate in hertz; when greater than 0 it replaces the filter contour. Default: 0.
- **shdepth:** a number greater or equal to 0 representing the sample & hold depth in hertz around the cutoff. Default: 0.
- **ringmod:** a number between 0 and 1 representing the level of the ring modulation of the two oscillators. Default: 0.
- **drive:** a number between 0 and 1 representing the amount of soft clip drive. Default: 0.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### bass_line

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **cutoff:** a number greater than 0 representing the cutoff frequency for the low pass filter. Default: 10000.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### basic_fm

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **mod:** a number greater than 0 representing the frequency of the modulator as a multiple of the carrier. Default: 2.
- **depth:** a number greater or equal to 0 representing the depth of the modulation. Default: 1000.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### basic_fm_env

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **mod:** a number greater than 0 representing the frequency of the modulator as a multiple of the carrier. Default: 2.
- **depth:** a number greater or equal to 0 representing the depth of the modulation. Default: 1000.
- **modattack:** a number greater or equal to 0 representing the attack time of the modulator as a multiple of the BPM. Default: 0.
- **modsustain:** a number greater or equal to 0 representing the sustain time of the modulator as a multiple of the BPM. Default: 0.
- **modrelease:** a number greater or equal to 0 representing the release time of the modulator as a multiple of the BPM. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### basic_fm_lfo

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 400.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **mod:** a number greater than 0 representing the frequency of the modulator as a multiple of the carrier. Default: 0.25.
- **depth:** a number greater or equal to 0 representing the depth of the modulation. Default: 1000.
- **lfo:** a number greater than 0 representing the frequency of the LFO in hertz. Default: 0.5. 
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### basic_fm_lfo_gliss

Parameters:

- **start:** a number greater than 0 representing the initial frequency in hertz. Default: 2000.
- **end:** a number greater than 0 representing the final frequency in hertz. Default: 100.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 8.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **mod:** a number greater than 0 representing the frequency of the modulator as a multiple of the carrier. Default: 0.125.
- **depth:** a number greater or equal to 0 representing the depth of the modulation. Default: 1000.
- **lfo:** a number greater than 0 representing the frequency of the LFO in hertz. Default: 0.3. 
- **modgliss:** a number that defines if the modulator slides along with the carrier, allowed values --> 0 -> fixed, 1 -> sliding. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### fm_in_series

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 200.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 8.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **modone:** a number greater than 0 representing the frequency of the first modulator as a multiple of the carrier. Default: 0.0625.
- **depthone:** a number greater or equal to 0 representing the depth of the modulation of the first modulator. Default: 3000.
- **oneattack:** a number greater or equal to 0 representing the attack time of the first modulator as a multiple of the BPM. Default: 0.
- **onesustain:** a number greater or equal to 0 representing the sustain time of the first modulator as a multiple of the BPM. Default: 0.
- **onerelease:** a number greater or equal to 0 representing the release time of the first modulator as a multiple of the BPM. Default: 16.
- **modtwo:** a number greater than 0 representing the frequency of the second modulator as a multiple of the first modulator. Default: 3.
- **depthtwo:** a number greater or equal to 0 representing the depth of the modulation of the second modulator. Default: 1000.
- **twoattack:** a number greater or equal to 0 representing the attack time of the second modulator as a multiple of the BPM. Default: 12.
- **twosustain:** a number greater or equal to 0 representing the sustain time of the second modulator as a multiple of the BPM. Default: 0.
- **tworelease:** a number greater or equal to 0 representing the release time of the second modulator as a multiple of the BPM. Default: 3.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### fm_in_parallel

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 200.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 8.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 8.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **modone:** a number greater than 0 representing the frequency of the first modulator as a multiple of the carrier. Default: 0.0625.
- **depthone:** a number greater or equal to 0 representing the depth of the modulation of the first modulator. Default: 3000.
- **oneattack:** a number greater or equal to 0 representing the attack time of the first modulator as a multiple of the BPM. Default: 0.
- **onesustain:** a number greater or equal to 0 representing the sustain time of the first modulator as a multiple of the BPM. Default: 0.
- **onerelease:** a number greater or equal to 0 representing the release time of the first modulator as a multiple of the BPM. Default: 16.
- **modtwo:** a number greater than 0 representing the frequency of the second modulator as a multiple of the first modulator. Default: 3.
- **depthtwo:** a number greater or equal to 0 representing the depth of the modulation of the second modulator. Default: 1000.
- **twoattack:** a number greater or equal to 0 representing the attack time of the second modulator as a multiple of the BPM. Default: 12.
- **twosustain:** a number greater or equal to 0 representing the sustain time of the second modulator as a multiple of the BPM. Default: 0.
- **tworelease:** a number greater or equal to 0 representing the release time of the second modulator as a multiple of the BPM. Default: 3.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### seven_fm

A carrier and **seven parallel sine modulators**, each pitched as a multiple of the
carrier and each with its own LFO slowly waving that modulator's depth — made for long,
slowly shifting drones. With the default values only the first two modulators are
audible (the other five sit at depth 0); switch them on one by one and listen.

Parameters:

- **frequency:** a number greater than 0 representing the frequency in hertz. Default: 600.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 2.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 2.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **modone:** a number greater than 0 representing the frequency of the first modulator as a multiple of the carrier. Default: 0.125.
- **depthone:** a number greater or equal to 0 representing the depth of the modulation of the first modulator. Default: 900.
- **lfoone:** a number greater than 0 representing the frequency of the first LFO in hertz. Default: 0.15.
- **modtwo:** a number greater than 0 representing the frequency of the second modulator as a multiple of the carrier. Default: 3.
- **depthtwo:** a number greater or equal to 0 representing the depth of the modulation of the second modulator. Default: 1700.
- **lfotwo:** a number greater than 0 representing the frequency of the second LFO in hertz. Default: 0.45.
- **modthree / modfour / modfive / modsix / modseven:** a number greater than 0 representing that modulator's frequency as a multiple of the carrier. Default: 1.
- **depththree / depthfour / depthfive / depthsix / depthseven:** a number greater or equal to 0 representing that modulator's depth. Default: 0 (off).
- **lfothree / lfofour / lfofive / lfosix / lfoseven:** a number greater than 0 representing that modulator's LFO frequency in hertz. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### overtone_drone

A sustained drone built the way Éliane Radigue's sources describe her sound: a fixed, **deliberately understated
fundamental** whose natural harmonics carry the music, each partial voiced as a **pair
of sines a few cents apart** so they beat against each other. The beating comes from
detuning, not vibrato — matching her avoidance of gestural pitch-writing. Defaults sit
pianissimo on purpose.

```
pulse 60;
overtone_drone frequency: 57, partials: 10, detune: 6, fundamental: 0.35, attack: 2, sustain: 14, release: 6, amplitude: 0.7;
wait 22;
```

Parameters:

- **frequency:** a number greater than 0 representing the fixed fundamental in hertz. Default: 55.
- **partials:** an integer between 1 and 32, how many natural harmonics to stack. Default: 8.
- **detune:** a number greater or equal to 0 representing the micro-detuning within each beating pair, in cents; a few cents gives the slow shimmer, larger values beat faster. Default: 5.
- **tilt:** a number greater or equal to 0, the overtone roll-off exponent (partial gain ~ 1 / harmonic^tilt). Default: 1.
- **fundamental:** a number between 0 and 1, the level of the 1st partial — kept low so the overtones dominate. Default: 0.4.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 8.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 4.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.5.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### beating_drone

Two sines (or triangles) a fixed beat-rate apart — the beat, in hertz, is a first-class
parameter instead of something you compute yourself from two detuned frequencies. Raise
`beat` and the pulsing audibly speeds up; lower it and the pulsing slows down, all the
way to zero (no beating at all).

Parameters:

- **frequency:** a number greater than 0 representing the center frequency in hertz. Default: 110.
- **beat:** a number greater or equal to 0 representing the beat rate in hertz (the distance between the pair). Default: 0.2.
- **wave:** the wave of both oscillators, 0 (sine) or 1 (triangle). Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 2.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 8.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 4.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.4.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### adnos_voice

Named for *Adnos*, the ARP 2500 piece built on very long, very slow parameter movement.
Where the other voices sculpt a note with an envelope, adnos_voice lets you send a note
on a **journey**: five of its parameters come in pairs — a starting value and an
`XXXto` destination — and if the destination is set, that parameter glides from start to
destination across the note's attack+sustain, then holds through the release.
"Open the filter over the next three minutes" is just `cutoff`/`cutoffto` with a long
`sustain`; a slowly quickening beat is `detune`/`detuneto`; a fundamental that drifts a
few cents is `frequency`/`frequencyto`.

A journey's `XXXto` value defaults to 0, meaning "no journey, stay put" — matching the
`frequencytwo: 0` convention used elsewhere in this file. Because `frequency`/`cutoff`/`q`
must always be positive, their journeys can move either linearly or exponentially
(`curve`); `detune`/`pan` can legitimately be 0 or negative, so their journeys always
move linearly, and — since 0 doubles as "no journey" — a target of *exactly* 0 for
either isn't reachable this way (use a very small number instead, like 0.001). A known,
documented trade for keeping this to five simple pairs instead of ten.

```
pulse 60;
adnos_voice frequency: 110, cutoff: 200, cutoffto: 4000, sustain: 60, amplitude: 0.35;
wait 65;
```

A `pan`/`panto` journey has no effect when rendered from the Node CLI — the Node
backend's stereo pan is a passthrough with no real `pan` parameter to journey (see the
headless parity caveats below); it renders correctly from the browser.

Parameters:

- **frequency:** a number greater than 0 representing the starting frequency of both oscillators, in hertz. Default: 110.
- **frequencyto:** a number greater or equal to 0 representing the frequency this note's pitch journeys to, in hertz; 0 means no journey. Default: 0.
- **detune:** a number representing the starting detune of the second oscillator, in cents (can be negative). Default: 4.
- **detuneto:** a number representing the detune this note's beat rate journeys to, in cents; 0 means no journey. Default: 0.
- **wave:** the wave of both oscillators, 0 (sine) or 1 (triangle). Default: 0.
- **cutoff:** a number greater than 0 representing the starting filter cutoff, in hertz. Default: 900.
- **cutoffto:** a number greater or equal to 0 representing the cutoff this note's filter journeys to, in hertz; 0 means no journey. Default: 0.
- **q:** a number greater than 0 representing the starting resonance of the filter. Default: 2.
- **qto:** a number greater or equal to 0 representing the resonance this note's filter journeys to; 0 means no journey. Default: 0.
- **pan:** a number between -1 and 1 representing the starting position in the stereo spectrum. Default: 0.
- **panto:** a number between -1 and 1 representing the position this note's pan journeys to; 0 means no journey. Default: 0.
- **curve:** how frequency/cutoff/q journeys are shaped, 0 (linear) or 1 (exponential); detune/pan journeys are always linear. Default: 1.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 20.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 60.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 30.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.35.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### the_room

Declares a shared reverb for the rest of the score — call it once near the top and
every instrument dispatched after it (any of them, unmodified) sends its signal
through the room before reaching wherever the piece's audio was already headed. It
is the one instrument that doesn't make a sound by itself; it changes where sound
*goes*. Call it again later to replace the space; leave it out entirely for a dry
piece. The room's tail keeps ringing after the score's last event, and both the
Node and browser renderers automatically extend the render to cover it, so nothing
gets clipped.

```
pulse 60;
the_room size: 0.8, mix: 0.4, damp: 0.4;
odyssey_voice frequency: 110, sustain: 2, cutoff: 800, amplitude: 0.5;
wait 3;
```

Parameters:

- **size:** a number between 0 and 1 representing the length of the reverb tail — larger means a bigger room. Default: 0.6.
- **mix:** a number between 0 and 1 representing the dry/wet balance. Default: 0.3.
- **damp:** a number between 0 and 1 representing how quickly high frequencies decay in the tail. Default: 0.5.

### play_sample

Parameters:

- **bank:** a number greater or equal to 0 representing the sample bank where to look for the sample. Default: 0.
- **sample:** a number greater or equal to 0 representing the sample in the selected bank. Default: 0.
- **rate:** a number different from 0 (can be positive or negative) representing the sample's playing speed, where 1 is the normal speed, greater to 1 means faster, and less than 1 means slower, a negative value plays the sample backwards. Default: 1.
- **envelope:** a number that defines if the sample will be played with an envelope, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.5.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### loop_sample

Parameters:

- **bank:** a number greater or equal to 0 representing the sample bank where to look for the sample. Default: 0.
- **sample:** a number greater or equal to 0 representing the sample in the selected bank. Default: 0.
- **rate:** a number different from 0 (can be positive or negative) representing the sample's playing speed, where 1 is the normal speed, greater to 1 means faster, and less than 1 means slower, a negative value plays the sample backwards. Default: 1.
- **duration:** a number greater than 0 representing the amount of time as a multiple of the BPM that the sample will be playing in a loop. Default: 4.
- **envelope:** a number that defines if the sample will be played with an envelope, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 3.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.5.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### loop_sample_lfo

The same as **loop_sample** but the rate is controlled by an LFO.

Parameters:

- **bank:** a number greater or equal to 0 representing the sample bank where to look for the sample. Default: 0.
- **sample:** a number greater or equal to 0 representing the sample in the selected bank. Default: 0.
- **reverse:** a number that defines if the sample will be played normal or backwards, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **bottom:** a number greater than 0 representing the bottom playing rate (1 is the normal speed, greater to 1 means faster, and less than 1 means slower). Default: 0.2.
- **top:** a number greater than 'bottom' representing the top playing rate (1 is the normal speed, greater to 1 means faster, and less than 1 means slower). Default: 1.4.
- **lfo:** a number greater than 0 representing the frequency of the LFO in hertz. Default: 0.2. 
- **duration:** a number greater than 0 representing the amount of time as a multiple of the BPM that the sample will be playing in a loop. Default: 4.
- **envelope:** a number that defines if the sample will be played with an envelope, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 3.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.5.
pan: a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### slide_sample

This one plays a sample (forwards or backwards) making a slide from one playing rate to another in the specified time. It works better with long samples.

Parameters:

- **bank:** a number greater or equal to 0 representing the sample bank where to look for the sample. Default: 2.
- **sample:** a number greater or equal to 0 representing the sample in the selected bank. Default: 6.
- **startrate:** a number greater than 0 representing the playing rate at the start of the slide (1 is the normal speed, greater to 1 means faster, and less than 1 means slower). Default: 1.
- **endrate:** a number greater than 0 representing the playing rate at the end of the slide (1 is the normal speed, greater to 1 means faster, and less than 1 means slower). Default: 0.1.
- **slidetime:** a number greater than 0 representing the amount of time as a multiple of the BPM that will take the sample to go from the 'startrate' to the 'endrate', if there is not enough sample to do the slide, the sample will stop playing once it reaches its end, otherwise it will continue playing at the 'endrate' for the remaining duration of the sample. Default: 4.
- **reverse:** a number that defines if the sample will be played normal or backwards, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **envelope:** a number that defines if the sample will be played with an envelope, allowed values --> 0 -> no, 1 -> yes. Default: 0.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Has no effect if 'envelope' value is 0. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 0.5.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

### simple_sequence

Not really an instrument, but a utility to play a sequence starting on a base frequency and going up or down at a fixed interval

Parameters:

- **instrument:** a number representing the instrument --> 0 --> simple_wave(sine), 1 --> simple_wave(triangle), 2 --> simple_wave(square), 3 --> simple_wave(sawtooth), 4 --> basic_synth, 5 --> basic_fm. Default: 0.
- **amount:** amount of notes to be played, must be an integer greater that 0. Default: 4.
- **base:** a number greater than 0 representing the base frequency in hertz. Default: 100.
- **interval:** a number greater or equal to 0 representing the interval in hertz. Default: 100.
- **direction:** a number representig the direction --> 0 --> down, 1 --> up. Default: 1.
- **wait:** a number greater or equal to 0 representing the wait time between notes as a multiple of the BPM. Default: 1.
- **attack:** a number greater or equal to 0 representing the attack time as a multiple of the BPM. Default: 0.
- **sustain:** a number greater or equal to 0 representing the sustain time as a multiple of the BPM. Default: 0.
- **release:** a number greater or equal to 0 representing the release time as a multiple of the BPM. Default: 1.
- **amplitude:** a number between 0 and 1 representing the amplitude. Default: 1.
- **pan:** a number between -1 and 1 representing the position of the sound in the stereo spectrum. Default: 0.
- **delaytime:** a number greater or equal to 0 representing the delay time as a multiple of the BPM, when 0, there's no delay. Default: 0.
- **feedback:** a number between 0 and 0.9 to control the delay's feedback. Default: 0.5.

Extra arguments in case of instrument being **basic_synth** or **basic_fm**

#### basic_synth

- **cutoff:** a number greater than 0 representing the cutoff frequency for the low pass filter. Default: 20000.
- **q:** a number between 1 and 25 representing the resonance of the filter. Default: 1.
- **contour:** a number between 0.1 and 1 representing the time (as multiple of the duration) for the filter to go from full open to the cutoff value. Default: 0.8.

#### basic_fm

- **mod:** a number greater than 0 representing the frequency of the modulator as a multiple of the carrier. Default: 2.
- **depth:** a number greater or equal to 0 representing the depth of the modulation. Default: 1000.

## the included samples and how to add your own

In order to keep the online demo functional, I've added some samples:

- **Bank 0:** a (very) little selection of percussion sounds taken from the [tidal-drum-machines](https://github.com/geikha/tidal-drum-machines) library. 
    - 0 - 5: bass drums.
    - 6 - 9: closed hi-hats.
    - 10 - 15: misc.
    - 16: a lonely open hi-hat.
    - 17 - 22: snare drums.
- **Bank 1:** some (very) lo-fi recordings of myself doing silly voices.
- **Bank 2:** a bunch of (very) silly samples from old educational movies.
- **Bank 3:** synth stuff created in Pure Data.

In order to add your own samples:

- Download *éliane* and serve it locally, there is a gazillion ways of doing that, live server will do the trick...
- Locate the 'samples' folder and copy there folders with samples inside, every folder will become a 'bank' and every sample will become, you guessed it, a sample.
- How *éliane* will recognize the folders/samples? you have to modify the 'samples.json' file that lives inside the samples folder, they will be loaded in order, so the first folder will become bank 0, the first sample in the folder will become sample 0 and so on...

```JSON
{
    "urls" : [
        [
            "/folder/sample_name.wav",
            "/folder/sample_name.wav",
            "/folder/sample_name.wav"
        ],
        [
            "/another_folder/sample_name.wav",
            "/another_folder/you_get_the_picture.wav"
        ]
    ]
}
```

## adding your own functions

In order to add your own functions to *éliane*, open `engine/shared/functions_register.js` and write your function(s) there (they become available to the browser **and** the Node renderer automatically), there are just a couple of rules for it to work:

- Be **careful** with your ears as you design your sounds.
- All functions MUST receive a **nextEvent** argument, in order to implement the mechanism that will keep the sequence going.
- The second argument must be a destructured object with defaults values, all arguments must be numbers.
- The third argument represents the CURRENT bpm, as is given to you by the interpreter and needed by the pulseToSeconds and createEnvelope utility functions, it's up to you to decide if it is of use to you or not.
- Function names must have at least two words in camel case.
- Did I say be **careful** with your ears?

```JS
function myFunction(nextEvent, {a = 12, b = 23, c = 23 },bpm){//BPM is optional

    //the stuff the function does

    //at the end of your function, add this, this is the mechanism that keeps the sequence going
    if(nextEvent){//if there's a next event
        nextFunction(nextEvent);//invoke the nextFunction (declared in the globals.js file) to keep the sequence going
    }
}
```
After doing that, you have to add it to the functions object at the very bottom of the file, then, you'll be able to call it as any other function:

```
my_function;
my_function a: 123, c: -23;
```

You will have in scope a 'context' constant that you can use to create your nodes and at the end you can just connect everything to the 'context.destination'.

Also, you'll have several other utilities in scope: the shared audio helpers (`pulseToSeconds`, `createOSC`, `createEnvelope`, `generateWhiteNoise`, `ringMod`, `setPan`) come from `engine/shared/audio-helpers.js`, and the browser wiring that provides them lives in `ui/js/context_utilities.js`.

Just remember, **be careful** with your ears.



## compile from CLI (Node.js)

If you want to use *éliane* without the frontend, you can compile any script into the same sequence event JSON used by the browser runtime:

Install dependencies first:

```bash
npm install
```

```bash
node cli/eliane-compile.js path/to/piece.eliane
```

Write to file:

```bash
node cli/eliane-compile.js path/to/piece.eliane --out piece.sequence.json
```

Include AST in output:

```bash
node cli/eliane-compile.js path/to/piece.eliane --ast --out piece.compile.json
```

You can also read from STDIN:

```bash
echo 'pulse 60; simple_wave frequency: 220; wait 1;' | node cli/eliane-compile.js -
```

## render WAV from CLI (Node.js)

You can render `.eliane` scripts headlessly and write a WAV file:

```bash
node cli/eliane-render.js path/to/piece.eliane --out piece.wav
```

With options:

```bash
node cli/eliane-render.js path/to/piece.eliane --out piece.wav --sample-rate 44100 --channels 2 --tail 3
```

From STDIN:

```bash
echo 'pulse 60; simple_wave frequency: 220, sustain: 1, release: 1; wait 2;' | node cli/eliane-render.js - --out test.wav
```

### headless parity caveats

- The headless renderer uses an offline Node audio backend and schedules events by absolute timeline position.
- Browser-only UI behavior (meters, DOM feedback, play/stop buttons) is not part of headless rendering.
- Stereo pan is currently treated as passthrough in Node (no spatial panner implementation in the selected backend), so rendered tone placement can differ from browser playback. The browser's **render** button doesn't have this limitation — it renders with the browser's own Web Audio engine.
- `simple_sequence` schedules its sub-events with real-time timers, so those sub-events don't land correctly in offline renders (Node or browser).
- `the_room`'s reverb (built from feedback delay loops) can be driven into non-finite/corrupted output by unusually loud or dense passages, in both renderers; the feedback gain is capped defensively and this held up for every realistic piece tried in verification, but it isn't a complete fix. The Node renderer detects non-finite samples and throws a clear error rather than silently writing a corrupted WAV. If a room-heavy piece renders suspiciously silent partway through in the browser, try lowering `amplitude`/`mix`, or splitting the loud section into its own render.

## the `eliane` command

The three CLIs are also reachable through a single dispatcher:

```bash
node cli/eliane.js compile path/to/piece.eliane
node cli/eliane.js render  path/to/piece.eliane --out piece.wav
node cli/eliane.js repl
```

(If installed/linked, the same commands are available as `eliane compile|render|repl`.)

## REPL

Live-code *éliane* from the terminal:

```bash
npm run repl
```

Type statements one per line — each is compiled immediately for feedback (a line that
fails to compile is ignored so the buffer stays valid). Commands start with `:`

```
éliane> pulse 60;
éliane> simple_wave frequency: 220, sustain: 1, release: 1;
éliane> wait 1;
éliane> :play                 # render the current script and play it
éliane> :render out.wav       # write the current script to a WAV
éliane> :show / :clear / :quit
```

Because Web Audio is browser-only, `:play` renders to a temp WAV and hands it to a system
audio player (`ffplay`, `afplay`, `aplay`/`paplay`, or PowerShell). Override with the
`ELIANE_PLAYER` environment variable; if no player is found it prints the rendered path.

## use as a library

The engine is embeddable in any Node program:

```js
const eliane = require("eliane"); // or require("./engine")

const compiled = eliane.compile("pulse 60; simple_wave frequency: 220; wait 1;");
console.log(compiled.event_count, compiled.timeline);

const wav = await eliane.renderToWav("pulse 60; simple_wave frequency: 220; wait 1;");
// -> a WAV Buffer you can write to disk or stream
```

Exports: `compile`, `buildTimeline`, `planTimeline`, `renderOfflineSequence`, `renderToBuffer`, `renderToWav`, `encodeWav`, `version`.

## project layout

```
engine/   the language, instruments, Node renderer, and the library API
ui/        the browser app (served from /ui/)
cli/       compile / render / repl command-line tools
samples/   WAV sample banks used by the renderer
tests/     node:test suites
```

To run the browser version locally:

```bash
npm start                # serves the repo root and opens http://localhost:8000/ui/
python3 -m http.server   # ...or any static server pointed at the repo root works too
```

See `CLAUDE.md` for the architecture and the rule about the single-sourced shared scripts.
The project's ethic is formalized in [`ETHOS.md`](./ETHOS.md), and [`ROADMAP.md`](./ROADMAP.md)
traces planned work back to user stories and to that ethic.

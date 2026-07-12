let examples = [
{
   name : "start here: annotated tutorial",
   code : `pulse 60;

# ============================================================================
#  eliane, annotated
# ----------------------------------------------------------------------------
#  A heavily commented walkthrough of the syntax and the option families
#  most instruments share. Read it top to bottom like a tutorial -- it's
#  also a real (if patchwork) little piece, not just silent declarations,
#  so press play and follow along. For the full instrument-by-instrument
#  parameter reference, see README.md's "the included functions" section;
#  this score focuses on the *patterns* that repeat across almost all of
#  them, so that reference reads a lot faster once you've been through this.
# ============================================================================


# ----------------------------------------------------------------------------
# 1. comments
# ----------------------------------------------------------------------------
# anything after a '#' is ignored until the end of the line, that's the
# entire comment syntax, no block comments, no closing marker needed.


# ----------------------------------------------------------------------------
# 2. variables
# ----------------------------------------------------------------------------
# a variable is: lowercasename = value; -- always ending in a semicolon.
# names are lowercase letters only, no digits, no underscores, no camelCase.
# a value can be ONE of: a number, a boolean, an array of numbers, a
# reference to another variable, or a single arithmetic/comparison
# expression between exactly two things (no chaining, no parentheses).

note = 220;                # a number
isquiet = true;             # a boolean, must be literally 'true' or 'false'
chord = [220, 277, 330];    # an array -- arrays can ONLY hold numbers
copyofnote = note;          # a reference to another variable
louder = !isquiet;          # '!' negates a boolean (or a boolean variable)

doubled = note * 2;         # arithmetic: + - * /  --  exactly ONE operator
istoohigh = note > 400;     # comparison: == != > >= < <=  --  exactly ONE

# arrays can be written into by index; any gaps get silently filled with 0,
# think of it as a very cheap substitute for a proper push():
chord[3] = 415;

# 'random' is a built-in variable, always in scope, starting at 0. you set
# it with the a_z_rotate utility rather than reach for Math.random():
a_z_rotate min: 200, max: 400, integer: 1;   # 'random' now holds an integer, 200-400
note = random;


# ----------------------------------------------------------------------------
# 3. function calls -- this is how you make sound
# ----------------------------------------------------------------------------
# every instrument is a function. calling it with no arguments uses all of
# its defaults:

simple_wave;
wait 1;

# add parameters after the name, each written 'name: value' -- the colon
# is glued to the name, "frequency :" (a space before the colon) is a
# syntax error. separate multiple parameters with commas:

simple_wave wave: 0, frequency: note, sustain: 1, amplitude: 0.5;
wait 1;

# 'wave' is a shared option on most oscillator-based instruments:
#   0 = sine, 1 = triangle, 2 = square, 3 = sawtooth
# here they are, back to back, on the same note, using our loop counter
# 'i' both as the wave number AND to show that parameters happily take
# variables, not just literal numbers:

i = 0;
repeat 4{
    simple_wave wave: i, frequency: 300, sustain: 0.3, release: 0.4, amplitude: 0.4;
    wait 0.5;
    i = i + 1;
}


# ----------------------------------------------------------------------------
# 4. pulse and wait -- how time works
# ----------------------------------------------------------------------------
# 'pulse' sets the tempo in BPM. 'wait' pauses the sequence before the next
# call, and its value is always a MULTIPLE of the current beat:
#   1 -> a quarter note, 0.5 -> an eighth, 0.25 -> a sixteenth, and so on.
# we're at pulse 60 (set at the very top), so right now 1 'wait' unit is
# exactly one second, easy arithmetic for following along:

simple_wave frequency: 400, sustain: 0.05, release: 0.1, amplitude: 0.4;
wait 1;      # a full second
simple_wave frequency: 400, sustain: 0.05, release: 0.1, amplitude: 0.4;
wait 0.5;    # half a second
simple_wave frequency: 400, sustain: 0.05, release: 0.1, amplitude: 0.4;
wait 0.25;   # a quarter second
simple_wave frequency: 400, sustain: 0.05, release: 0.1, amplitude: 0.4;
wait 1;

# calling 'pulse' again changes the tempo for everything that follows --
# already-scheduled events are unaffected, only future 'wait' calls feel it:

pulse 120;   # twice as fast: the SAME 'wait 1' now means half a second
simple_wave wave: 2, frequency: 500, sustain: 0.1, release: 0.1, amplitude: 0.35;
wait 1;
simple_wave wave: 2, frequency: 500, sustain: 0.1, release: 0.1, amplitude: 0.35;
wait 1;

pulse 60;    # back to a comfortable tempo for the rest of the tour


# ----------------------------------------------------------------------------
# 5. repeat -- and a little randomness
# ----------------------------------------------------------------------------
# 'repeat' takes a number (or a variable) and a block; we already used it
# above for the waveform tour. here's a short rising line built the same way:

count = 3;
note = 300;
repeat count{
    simple_wave frequency: note, sustain: 0.3, release: 0.3, amplitude: 0.4;
    wait 0.5;
    note = note + 150;
}

# a_z_rotate can also drive 'repeat' itself, for a passage of unpredictable
# length -- min/max define the range, 'integer: 1' (the default) rounds to
# a whole number, pass 'integer: 0' for a float instead:

a_z_rotate min: 2, max: 5, integer: 1;   # 'random' now decides how many notes we get
repeat random{
    a_z_rotate min: 300, max: 900, integer: 0;   # and now it decides the pitch
    simple_wave wave: 2, frequency: random, sustain: 0.15, release: 0.2, amplitude: 0.3;
    wait 0.3;
}


# ----------------------------------------------------------------------------
# 6. if / else
# ----------------------------------------------------------------------------
# conditions can only be a single boolean/variable, a negated one ('!x'),
# or a straight comparison between two variables/numbers -- no '&&', no
# '||', no parentheses, no chaining several comparisons together.

loud = true;
if loud{
    simple_wave frequency: 500, sustain: 0.3, release: 0.3, amplitude: 0.6;
}else{
    simple_wave frequency: 500, sustain: 0.3, release: 0.3, amplitude: 0.2;
}
wait 1;

threshold = 250;
pitch = 300;
if pitch > threshold{
    simple_wave wave: 1, frequency: pitch, sustain: 0.4, release: 0.4, amplitude: 0.4, pan: 0.5;
}
wait 1;


# ----------------------------------------------------------------------------
# 7. the envelope / amplitude / pan / delay family
# ----------------------------------------------------------------------------
# almost every instrument shares this same handful of options:
#   attack, sustain, release -- envelope stages, each a multiple of the
#                                beat, exactly like 'wait'
#   amplitude                -- loudness, usually 0 to 1
#   pan                      -- stereo position, -1 (hard left) to 1 (hard right)
#   delaytime, feedback      -- an optional echo; delaytime 0 means no delay,
#                                feedback (0 to 0.9) controls how long it trails

simple_wave frequency: 300, attack: 0.1, sustain: 0.5, release: 1, amplitude: 0.5, pan: -0.8, delaytime: 0.5, feedback: 0.4;
wait 2;


# ----------------------------------------------------------------------------
# 8. filters -- cutoff, q, contour
# ----------------------------------------------------------------------------
# instruments with a filter (basic_synth, bass_line, odyssey_voice...) add
# 'cutoff' (the filter's frequency ceiling, in hertz) and usually 'q' (how
# resonant/peaky the filter sounds at that ceiling). here's the same note
# with a gentle filter, then a sharply resonant one:

basic_synth frequency: 150, sustain: 1, release: 1, cutoff: 1200, q: 1, contour: 0.8, amplitude: 0.3;
wait 1.5;
basic_synth frequency: 150, sustain: 1, release: 1, cutoff: 1200, q: 15, contour: 0.8, amplitude: 0.2;
wait 1.5;


# ----------------------------------------------------------------------------
# 9. FM -- mod and depth
# ----------------------------------------------------------------------------
# frequency modulation instruments (basic_fm and friends) add 'mod' (the
# modulator's frequency as a multiple of the note's own frequency) and
# 'depth' (how far it swings the pitch). low mod + low depth is subtle
# vibrato-ish shimmer; push either one and it turns metallic, bell-like:

basic_fm frequency: 220, sustain: 1, release: 1, mod: 1, depth: 200, amplitude: 0.4;
wait 1.5;
basic_fm frequency: 220, sustain: 1, release: 1, mod: 3.5, depth: 1800, amplitude: 0.4;
wait 1.5;


# ----------------------------------------------------------------------------
# 10. samples
# ----------------------------------------------------------------------------
# play_sample picks a recorded sound instead of synthesizing one: 'bank'
# selects a folder of samples, 'sample' selects one inside it (see
# README.md's "the included samples" section for what's in each bank).

play_sample bank: 0, sample: 0, amplitude: 0.5;
wait 0.5;
play_sample bank: 0, sample: 6, amplitude: 0.4;
wait 1;


# ----------------------------------------------------------------------------
# 11. the_room -- a shared space, and a closing flourish
# ----------------------------------------------------------------------------
# the_room is the one instrument that makes no sound by itself: call it
# once and everything dispatched after it (unmodified) sends its signal
# through a shared reverb before reaching wherever the piece's audio was
# already headed. a little bit of space to close things out, combining a
# few of the instruments this tour introduced:

the_room size: 0.6, mix: 0.35, damp: 0.5;

basic_synth frequency: 165, sustain: 2, release: 2, cutoff: 900, q: 3, amplitude: 0.2, pan: -0.4;
odyssey_voice frequency: 82.5, sustain: 2, release: 2, cutoff: 700, q: 4, amplitude: 0.3, pan: 0.4;
wait 2.5;
basic_synth frequency: 220, sustain: 2, release: 2, cutoff: 1400, q: 2, amplitude: 0.2;
wait 3;

# that's the whole language. everything else in the other examples, and
# every other instrument in README.md, is built from exactly these pieces:
# variables, function calls, pulse/wait, repeat, if/else -- and instruments
# that all lean on the same envelope/amplitude/pan/delay/filter/FM options
# you just heard.`
},
{
   name : "little castle (fm)",
   code : `pulse 160;

# voices
a = [390,420,390,435];
b = [780,960,870,1020];
c = [840,600];
d = [335,300,275,232.5,187.5];

# indexes
ia = 0;
ib = 0;
ic = 0;
id = 0;

# A
notes = [390,780,840,335,960];
depthone = 50;
depthtwo = 100;

repeat 4{
   i = 0;
   delaytime = 0;
   repeat 5{

      if i == 0{
          amplitude = 0.7;
      }else{
         if i == 3{
             amplitude = 0.5;
         }else{
            amplitude = 0.3;
         }
      }
     
      if i == 1{
         delaytime = 1.5;
      }
     
      fm_in_parallel frequency: notes[i], sustain: 1, release: 0.1, modone: 0.25, depthone: depthone, oneattack: 0.66, onerelease: 0.34, modtwo: 3, depthtwo: depthtwo, twoattack: 0.5, tworelease: 0.5, delaytime: delaytime, amplitude: 0.4;
      wait 1;
      i = i + 1;
   }
   depthone = depthone + 100;
   depthtwo = depthtwo + 150;
}

wait 4;

# B

repeatb = true;

repeat 20{
   notes = [];
   
   notes[0] = a[ia];
   notes[1] = b[ib];
   notes[2] = c[ic];
   notes[3] = d[id];

   i = 0;
   delaytime = 0;
   repeat 4{

      if i == 0{
          amplitude = 0.7;
      }else{
         if i == 3{
             amplitude = 0.5;
         }else{
            amplitude = 0.3;
         }
      }
      
      if i == 1{
         delaytime = 1.5;
      }
      
      fm_in_parallel frequency: notes[i], sustain: 1, release: 0.1, modone: 0.25, depthone: 500, oneattack: 0.66, onerelease: 0.34, modtwo: 3, depthtwo: 100, twoattack: 0.5, tworelease: 0.5, delaytime: delaytime, amplitude: amplitude;
      wait 1;
      i = i + 1;
   }
   
   nexta = ia + 1;
   if nexta <= 3{
      ia = nexta;
   }else{
      ia = 0;
   }

   if !repeatb{ # if we don't want to repeat
      nextb = ib + 1;
      if nextb <= 3{
         ib = nextb;
      }else{
         ib = 0;
      }
   }
   repeatb = !repeatb; # toggle repeat

   nextc = ic + 1;
   if nextc <= 1{
      ic = nextc;
   }else{
      ic = 0;
   }

   nextd = id + 1;
   if nextd <= 4{
      id = nextd;
   }else{
      id = 0;
   }

}

wait 8;

# C

notes = [960,390,840,335,780];
depthone = 50;
depthtwo = 100;

repeat 8{
   i = 0;
   delaytime = 0;
   repeat 5{

      if i == 0{
          amplitude = 0.7;
      }else{
         if i == 4{
             amplitude = 0.5;
         }else{
            amplitude = 0.3;
         }
      }
     
      if i == 1{
         delaytime = 1.5;
      }
     
      fm_in_parallel frequency: notes[i], sustain: 1, release: 0.1, modone: 0.25, depthone: depthone, oneattack: 0.66, onerelease: 0.34, modtwo: 3, depthtwo: depthtwo, twoattack: 0.5, tworelease: 0.5, delaytime: delaytime, amplitude: amplitude;
      wait 1;
      i = i + 1;
   }
   depthone = depthone * 1.35;
   depthtwo = depthtwo * 1.35;
}`
},

{
   name : "odyssey: sci-fi bass",
   code : `pulse 120;

# a duophonic bass with sample & hold burbling the filter
repeat 4{
   odyssey_voice frequency: 55, frequencytwo: 82.5, detune: 9, sustain: 2, sustainlevel: 0.5, cutoff: 500, q: 8, shrate: 12, shdepth: 350, drive: 0.4, amplitude: 0.6;
   wait 4;
}`
},
{
   name : "odyssey: acid line",
   code : `pulse 130;

# gliding line, the filter contour opens a random amount on every note
notes = [55,55,110,65.41,49,55,82.41,73.42];
i = 0;

repeat 16{
   a_z_rotate min: 3, max: 6;
   odyssey_voice frequency: notes[i], glide: 0.08, glidefrom: 40, wavetwo: 0, detune: 6, attack: 0.01, decay: 0.15, sustain: 0.1, sustainlevel: 0.4, release: 0.1, cutoff: 300, contour: random, q: 7, drive: 0.5, amplitude: 0.6;
   i = i + 1;
   if i == 8{
      i = 0;
   }
   wait 0.5;
}`
},
{
   name : "odyssey: trill duet",
   code : `pulse 60;

# two square voices trilling at different speeds (square LFO on pitch)
odyssey_voice frequency: 392, frequencytwo: 588, waveone: 1, wavetwo: 1, attack: 0.5, sustain: 2.5, sustainlevel: 0.8, release: 1, cutoff: 1800, contour: 1, q: 2, lforate: 5.5, lfowave: 1, lfopitch: 200, amplitude: 0.35, pan: -0.5;
wait 2;
odyssey_voice frequency: 294, frequencytwo: 441, waveone: 1, wavetwo: 1, attack: 0.5, sustain: 3, sustainlevel: 0.8, release: 1.5, cutoff: 1500, contour: 1, q: 2, lforate: 7, lfowave: 1, lfopitch: 200, amplitude: 0.35, pan: 0.5;
wait 4;`
},
{
   name : "odyssey: ring bells",
   code : `pulse 90;

# ring modulation of two inharmonic squares, bell shaped envelope, a little delay
repeat 6{
   a_z_rotate min: 220, max: 880, integer: 0;
   f = random;
   ftwo = f * 1.416;
   odyssey_voice frequency: f, frequencytwo: ftwo, mix: 0.15, ringmod: 1, waveone: 1, wavetwo: 1, attack: 0.01, decay: 1, sustain: 0, sustainlevel: 0.05, release: 1.5, cutoff: 5000, contour: 0, q: 1, amplitude: 0.35, delaytime: 0.66, feedback: 0.4;
   wait 1;
}`
},
{
   name : "beating drone",
   code : `pulse 60;

# voices a few tenths of a hertz apart: the music is in the beating
# (for the long-form version of this idea, explore seven_fm)
odyssey_voice frequency: 110, frequencytwo: 110.4, detune: 0, wavetwo: 0, attack: 4, decay: 0, sustain: 8, sustainlevel: 1, release: 6, cutoff: 700, contour: 0, q: 1, amplitude: 0.3, pan: -0.2;
odyssey_voice frequency: 164.8, frequencytwo: 165.3, detune: 0, wavetwo: 0, attack: 6, decay: 0, sustain: 6, sustainlevel: 1, release: 6, cutoff: 600, contour: 0, q: 1, amplitude: 0.22, pan: 0.2;
wait 18;`
},
{
   name : "piece: vertigo of held tones",
   code : `pulse 60;

# vertigo of held tones
# five entrances, one letting go. every voice is a pair of oscillators
# a fraction of a hertz apart: what moves is the beating, not the notes.

# I. the low fifth
odyssey_voice frequency: 55, frequencytwo: 55.15, detune: 0, wavetwo: 0, attack: 12, decay: 0, sustain: 34, sustainlevel: 1, release: 22, cutoff: 280, contour: 0, q: 1, amplitude: 0.22, pan: -0.15;
odyssey_voice frequency: 82.5, frequencytwo: 82.72, detune: 0, wavetwo: 0, attack: 18, decay: 0, sustain: 28, sustainlevel: 1, release: 20, cutoff: 240, contour: 0, q: 1, amplitude: 0.16, pan: 0.15;
wait 22;

# II. the octave, beating slower
odyssey_voice frequency: 110, frequencytwo: 110.22, detune: 0, wavetwo: 0, attack: 16, decay: 0, sustain: 32, sustainlevel: 1, release: 22, cutoff: 480, contour: 0, q: 1, amplitude: 0.12, pan: 0.35;
wait 20;

# III. an fm halo far above
seven_fm frequency: 220, attack: 22, sustain: 44, release: 30, modone: 0.5, depthone: 30, lfoone: 0.04, modtwo: 1.498, depthtwo: 50, lfotwo: 0.07, amplitude: 0.09, pan: -0.35;
wait 26;

# IV. the third asks a question
odyssey_voice frequency: 132, frequencytwo: 132.3, detune: 0, wavetwo: 0, attack: 20, decay: 0, sustain: 26, sustainlevel: 1, release: 24, cutoff: 520, contour: 0, q: 1, amplitude: 0.08, pan: -0.5;
wait 24;

# V. the ground answers, then everything lets go
odyssey_voice frequency: 41.2, frequencytwo: 41.31, detune: 0, wavetwo: 0, attack: 14, decay: 0, sustain: 24, sustainlevel: 1, release: 26, cutoff: 200, contour: 0, q: 1, amplitude: 0.2, pan: 0;`
},
{
   name : "piece: night procession",
   code : `pulse 100;

# night procession
# bells call, a bass answers, a lead wanders through, the bells close it.

bassnotes = [55,55,82.41,73.42];

# I. three bells to open
repeat 3{
   a_z_rotate min: 330, max: 660, integer: 0;
   f = random;
   ftwo = f * 1.416;
   odyssey_voice frequency: f, frequencytwo: ftwo, mix: 0.15, ringmod: 1, waveone: 1, wavetwo: 1, attack: 0.01, decay: 2, sustain: 0, sustainlevel: 0.05, release: 2, cutoff: 4500, contour: 0, q: 1, amplitude: 0.3, delaytime: 1.5, feedback: 0.35, pan: -0.3;
   wait 3;
}

# II. the bass enters alone
i = 0;
repeat 32{
   odyssey_voice frequency: bassnotes[i], glide: 0.06, glidefrom: 45, wavetwo: 0, attack: 0.01, decay: 0.2, sustain: 0.15, sustainlevel: 0.35, release: 0.15, cutoff: 350, contour: 2.5, q: 6, drive: 0.45, amplitude: 0.5;
   i = i + 1;
   if i == 4{
      i = 0;
   }
   wait 1;
}

# III. the lead wanders in over the procession
leadnotes = [220,246.94,196,220];
j = 0;
k = 0;
repeat 64{
   odyssey_voice frequency: bassnotes[j], glide: 0.06, glidefrom: 45, wavetwo: 0, attack: 0.01, decay: 0.2, sustain: 0.15, sustainlevel: 0.35, release: 0.15, cutoff: 350, contour: 2.5, q: 6, drive: 0.45, amplitude: 0.5;
   j = j + 1;
   if j == 4{
      j = 0;
   }
   if k == 8{
      odyssey_voice frequency: leadnotes[0], frequencytwo: 330, waveone: 1, wavetwo: 1, attack: 0.3, sustain: 3, sustainlevel: 0.7, release: 1.5, cutoff: 1600, contour: 1, q: 2, lforate: 5.5, lfowave: 1, lfopitch: 180, amplitude: 0.18, pan: 0.4;
   }
   if k == 20{
      odyssey_voice frequency: leadnotes[1], frequencytwo: 370.4, waveone: 1, wavetwo: 1, attack: 0.3, sustain: 3, sustainlevel: 0.7, release: 1.5, cutoff: 1500, contour: 1, q: 2, lforate: 7, lfowave: 1, lfopitch: 180, amplitude: 0.18, pan: -0.4;
   }
   if k == 32{
      odyssey_voice frequency: leadnotes[2], frequencytwo: 294, waveone: 1, wavetwo: 1, attack: 0.3, sustain: 4, sustainlevel: 0.7, release: 2, cutoff: 1400, contour: 1, q: 2, lforate: 4.5, lfowave: 1, lfopitch: 180, amplitude: 0.18, pan: 0.4;
   }
   if k == 44{
      odyssey_voice frequency: leadnotes[3], frequencytwo: 330, waveone: 1, wavetwo: 1, attack: 0.3, sustain: 3, sustainlevel: 0.7, release: 1.5, cutoff: 1600, contour: 1, q: 2, lforate: 6, lfowave: 1, lfopitch: 180, amplitude: 0.18, pan: -0.4;
   }
   if k == 56{
      odyssey_voice frequency: 164.81, frequencytwo: 246.94, waveone: 1, wavetwo: 1, attack: 0.5, sustain: 4, sustainlevel: 0.7, release: 2.5, cutoff: 1200, contour: 1, q: 2, lforate: 3.5, lfowave: 1, lfopitch: 150, amplitude: 0.18, pan: 0;
   }
   k = k + 1;
   wait 1;
}

# IV. the ground opens under the last bells
odyssey_voice frequency: 55, frequencytwo: 55.2, detune: 0, wavetwo: 0, attack: 4, decay: 0, sustain: 10, sustainlevel: 1, release: 8, cutoff: 400, contour: 0, q: 1, amplitude: 0.25;
repeat 3{
   wait 4;
   a_z_rotate min: 440, max: 880, integer: 0;
   f = random;
   ftwo = f * 1.416;
   odyssey_voice frequency: f, frequencytwo: ftwo, mix: 0.15, ringmod: 1, waveone: 1, wavetwo: 1, attack: 0.01, decay: 2.5, sustain: 0, sustainlevel: 0.05, release: 2.5, cutoff: 4000, contour: 0, q: 1, amplitude: 0.25, delaytime: 1.5, feedback: 0.35, pan: 0.3;
}`
},
{
   name : "piece: a lake of tones (6 min)",
   code : `pulse 60;

# a lake of tones
# a long drone in twelve entrances. nothing here is an event to notice:
# every voice is two oscillators a fraction of a hertz apart, and the piece
# is the slow weather of their beatings crossing each other.
# just intonation around A (55): 3/2 fifths, 5/4 thirds.

the_room size: 0.85, mix: 0.35, damp: 0.4;

# I. the surface: the low fifth, breathing at different speeds
odyssey_voice frequency: 55, frequencytwo: 55.12, detune: 0, wavetwo: 0, attack: 20, decay: 0, sustain: 70, sustainlevel: 1, release: 40, cutoff: 300, contour: 0, q: 1, amplitude: 0.2, pan: -0.2;
odyssey_voice frequency: 82.5, frequencytwo: 82.66, detune: 0, wavetwo: 0, attack: 30, decay: 0, sustain: 60, sustainlevel: 1, release: 40, cutoff: 260, contour: 0, q: 1, amplitude: 0.13, pan: 0.2;
wait 30;

# II. the octave joins
odyssey_voice frequency: 110, frequencytwo: 110.2, detune: 0, wavetwo: 0, attack: 25, decay: 0, sustain: 60, sustainlevel: 1, release: 45, cutoff: 480, contour: 0, q: 1, amplitude: 0.11, pan: 0.35;
wait 25;

# III. an fm halo hangs above the water
seven_fm frequency: 220, attack: 35, sustain: 80, release: 50, modone: 0.5, depthone: 25, lfoone: 0.03, modtwo: 1.5, depthtwo: 40, lfotwo: 0.05, amplitude: 0.07, pan: -0.35;
wait 30;

# IV. the third arrives, asking
odyssey_voice frequency: 137.5, frequencytwo: 137.78, detune: 0, wavetwo: 0, attack: 30, decay: 0, sustain: 45, sustainlevel: 1, release: 40, cutoff: 520, contour: 0, q: 1, amplitude: 0.07, pan: -0.45;
wait 25;

# V. the low A swells again underneath, beating slower than before
odyssey_voice frequency: 55, frequencytwo: 55.09, detune: 0, wavetwo: 0, attack: 25, decay: 0, sustain: 55, sustainlevel: 1, release: 50, cutoff: 320, contour: 0, q: 1, amplitude: 0.15, pan: 0;
wait 30;

# VI. the fifth above the octave, thin
odyssey_voice frequency: 165, frequencytwo: 165.3, detune: 0, wavetwo: 0, attack: 30, decay: 0, sustain: 40, sustainlevel: 1, release: 40, cutoff: 620, contour: 0, q: 1, amplitude: 0.06, pan: 0.45;
wait 30;

# VII. a second halo, higher and quieter
seven_fm frequency: 330, attack: 40, sustain: 50, release: 45, modone: 0.5, depthone: 18, lfoone: 0.025, modtwo: 1.5, depthtwo: 28, lfotwo: 0.04, amplitude: 0.045, pan: 0.3;
wait 30;

# VIII. the fifth returns, a little darker
odyssey_voice frequency: 82.5, frequencytwo: 82.62, detune: 0, wavetwo: 0, attack: 25, decay: 0, sustain: 45, sustainlevel: 1, release: 50, cutoff: 240, contour: 0, q: 1, amplitude: 0.1, pan: -0.25;
wait 25;

# IX. and the octave, slower still
odyssey_voice frequency: 110, frequencytwo: 110.15, detune: 0, wavetwo: 0, attack: 30, decay: 0, sustain: 35, sustainlevel: 1, release: 50, cutoff: 440, contour: 0, q: 1, amplitude: 0.08, pan: 0.25;
wait 30;

# X. the ground: the E below everything
odyssey_voice frequency: 41.25, frequencytwo: 41.34, detune: 0, wavetwo: 0, attack: 20, decay: 0, sustain: 35, sustainlevel: 1, release: 50, cutoff: 200, contour: 0, q: 1, amplitude: 0.17, pan: 0;
wait 25;

# XI. one high shimmer, almost not there
odyssey_voice frequency: 275, frequencytwo: 275.5, detune: 0, wavetwo: 0, attack: 30, decay: 0, sustain: 25, sustainlevel: 1, release: 35, cutoff: 900, contour: 0, q: 1, amplitude: 0.035, pan: 0.5;

# XII. after this, only releases: the lake empties for the last minute and a half`
},
{
   name : "radigue: overtone field",
   code : `pulse 60;

# radigue sound-bridge (from PR #3): an understated fundamental,
# harmonics in beating pairs — the overtones carry the music
overtone_drone frequency: 57, partials: 10, detune: 6, fundamental: 0.35, attack: 2, sustain: 14, release: 6, amplitude: 0.7;
wait 22;`
},
{
   name : "adnos: filter opens",
   code : `pulse 60;

# the filter opens from a whisper to full brightness over the whole note
adnos_voice frequency: 110, cutoff: 200, cutoffto: 4000, sustain: 20, attack: 2, release: 3, amplitude: 0.4;
wait 26;`
},
{
   name : "beating drone (Hz)",
   code : `pulse 60;

# the beat rate is a direct parameter: raise it and the pulsing speeds up
beating_drone frequency: 110, beat: 1.5, sustain: 10, attack: 2, release: 3, amplitude: 0.4;
wait 16;`
},
{
   name : "piece: adnos study (2 min)",
   code : `pulse 60;

# adnos study
# named for Adnos, the ARP 2500 piece built on very slow parameter movement.
# three voices, each a single held note that spends its whole life journeying:
# one opens its filter from a whisper to full brightness, one drifts a fifth
# upward while its beat quickens, one glides from hard left to hard right.
# nothing here repeats or re-enters — the movement is entirely inside the notes.

the_room size: 0.75, mix: 0.3, damp: 0.45;

# I. the filter opens, glacially, from near-silence to full voice
adnos_voice frequency: 55, detune: 3, wave: 0, cutoff: 90, cutoffto: 3000, q: 1.5, curve: 1, attack: 15, sustain: 60, release: 20, amplitude: 0.3, pan: -0.3;
wait 20;

# II. a fifth above, drifting up a fifth itself while the beat quickens
adnos_voice frequency: 82.5, frequencyto: 110, detune: 2, detuneto: 40, wave: 0, cutoff: 500, cutoffto: 500, q: 1, curve: 1, attack: 20, sustain: 55, release: 25, amplitude: 0.22, pan: 0.2;
wait 25;

# III. a high voice that glides across the whole stereo field
adnos_voice frequency: 220, detune: 4, wave: 1, cutoff: 1200, cutoffto: 2600, q: 2, curve: 1, attack: 25, sustain: 45, release: 20, amplitude: 0.12, pan: -1, panto: 1;`
}
]

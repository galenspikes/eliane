let examples = [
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
}
]

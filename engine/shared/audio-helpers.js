/*
 * Audio helper factory shared by the browser and the Node offline renderer.
 *
 * The instruments in functions_register.js call these helpers (createOSC,
 * createEnvelope, ...) as ambient globals. Both targets build them from the
 * same logic here, parameterized by an audio `context` and a set of node
 * `constructors` so the only difference between browser and Node lives in those
 * inputs (native Web Audio nodes vs. web-audio-engine shims), never in the
 * helper bodies. Loads as CommonJS in Node and window.elianeAudioHelpers in the
 * browser.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.elianeAudioHelpers = api;
    }
})(function () {
    function createAudioHelpers({ context, constructors }) {
        function pulseToSeconds(value, bpm) {
            return (value * bpm) / 1000;
        }

        function createOSC(frequency, type) {
            return new constructors.OscillatorNode(context, { type, frequency });
        }

        function createEnvelope(amplitude, attack, sustain, release, bpm) {
            const envelope = new constructors.GainNode(context);
            envelope.gain.cancelScheduledValues(context.currentTime);
            envelope.gain.setValueAtTime(0, context.currentTime);
            envelope.gain.linearRampToValueAtTime(amplitude, context.currentTime + pulseToSeconds(attack, bpm));
            envelope.gain.linearRampToValueAtTime(
                amplitude,
                context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm)
            );
            envelope.gain.exponentialRampToValueAtTime(
                0.0001,
                context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm) + pulseToSeconds(release, bpm)
            );
            envelope.gain.linearRampToValueAtTime(
                0,
                context.currentTime + pulseToSeconds(attack, bpm) + pulseToSeconds(sustain, bpm) + pulseToSeconds(release, bpm) + 0.01
            );
            return envelope;
        }

        function generateWhiteNoise(duration) {
            const bufferSize = context.sampleRate * duration;
            const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
            const output = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            return buffer;
        }

        function ringMod(wave, frequency, duration) {
            const ringModulator = new constructors.GainNode(context);
            const waves = ["sine", "triangle", "square", "sawtooth"];
            const modulator = createOSC(frequency, waves[wave]);
            modulator.connect(ringModulator.gain);
            modulator.start(context.currentTime);
            modulator.stop(context.currentTime + duration);
            return ringModulator;
        }

        function setPan(pan) {
            return new constructors.StereoPannerNode(context, { pan });
        }


        /*
         * createSpace: a shared reverb (used by the_room). Schroeder topology
         * built only from Delay/Gain/Biquad primitives so the browser and the
         * Node backend produce the same space (the Node backend's ConvolverNode
         * exists but outputs silence, so convolution is out). Four parallel
         * damped comb filters into two series allpasses; stereo signals pass
         * through per-channel, so voice panning survives into the wet path.
         *   size 0..1 -> tail length (RT60 0.5s..7.5s)
         *   mix  0..1 -> dry/wet balance
         *   damp 0..1 -> high-frequency decay (lowpass in each comb loop)
         */
        function createSpace(size, mix, damp) {
            const input = new constructors.GainNode(context, { gain: 1 });
            const output = new constructors.GainNode(context, { gain: 1 });

            const dry = new constructors.GainNode(context, { gain: 1 - mix });
            input.connect(dry);
            dry.connect(output);

            const rt60 = 0.5 + size * 7;
            const dampCutoff = 12000 - damp * 10000;

            const wetSend = new constructors.GainNode(context, { gain: 0.25 }); // 4 combs sum back up
            input.connect(wetSend);
            const combSum = new constructors.GainNode(context, { gain: 1 });
            [0.0297, 0.0371, 0.0411, 0.0437].forEach((delaySeconds) => {
                const delay = new constructors.DelayNode(context, { maxDelayTime: delaySeconds + 0.01 });
                delay.delayTime.value = delaySeconds;
                const feedback = new constructors.GainNode(context, {
                    gain: Math.min(0.7, Math.pow(10, (-3 * delaySeconds) / rt60))
                });
                const dampFilter = new constructors.BiquadFilterNode(context, {
                    type: "lowpass",
                    frequency: dampCutoff
                });
                wetSend.connect(delay);
                delay.connect(dampFilter);
                dampFilter.connect(feedback);
                feedback.connect(delay);
                delay.connect(combSum);
            });

            let stage = combSum; // two series allpasses smear the comb resonances
            [0.005, 0.0017].forEach((delaySeconds) => {
                const g = 0.7;
                const sum = new constructors.GainNode(context, { gain: 1 });
                const delay = new constructors.DelayNode(context, { maxDelayTime: delaySeconds + 0.01 });
                delay.delayTime.value = delaySeconds;
                const feedbackGain = new constructors.GainNode(context, { gain: g });
                const feedforwardGain = new constructors.GainNode(context, { gain: -g });
                const allpassOut = new constructors.GainNode(context, { gain: 1 });
                stage.connect(sum);
                sum.connect(delay);
                delay.connect(feedbackGain);
                feedbackGain.connect(sum);
                sum.connect(feedforwardGain);
                feedforwardGain.connect(allpassOut);
                delay.connect(allpassOut);
                stage = allpassOut;
            });

            const wet = new constructors.GainNode(context, { gain: mix });
            stage.connect(wet);
            wet.connect(output);

            return { input, output, tailSeconds: rt60 };
        }

        return {
            pulseToSeconds,
            createOSC,
            createEnvelope,
            generateWhiteNoise,
            ringMod,
            setPan,
            createSpace
        };
    }

    return { createAudioHelpers };
});

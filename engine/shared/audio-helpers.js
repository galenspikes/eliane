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

        return {
            pulseToSeconds,
            createOSC,
            createEnvelope,
            generateWhiteNoise,
            ringMod,
            setPan
        };
    }

    return { createAudioHelpers };
});

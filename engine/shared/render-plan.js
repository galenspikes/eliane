/*
 * Offline-render planning shared by the Node renderer and the browser's
 * render button: per-event duration estimation and total render length.
 * Single source of truth so the two offline paths can't drift. Loads as a
 * CommonJS module in Node and attaches to window.elianeRenderPlan in the
 * browser.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.elianeRenderPlan = api;
    }
})(function () {
    function estimateEventDurationSeconds(event, sampleBanks) {
        const args = event.args || {};
        const bpmUnitSeconds = event.bpm / 1000;
        const adsr = ((args.attack || 0) + (args.decay || 0) + (args.sustain || 0) + (args.release || 0)) * bpmUnitSeconds;
        const duration = (args.duration || 0) * bpmUnitSeconds;
        const slide = (args.slidetime || 0) * bpmUnitSeconds;
        const modEnvelope = ((args.modattack || 0) + (args.modsustain || 0) + (args.modrelease || 0)) * bpmUnitSeconds;
        const delayTail = (args.delaytime || 0) * bpmUnitSeconds * 4;

        if (event.functionName === "playSample") {
            const bank = args.bank || 0;
            const sample = args.sample || 0;
            const rate = Math.abs(args.rate || 1) || 1;
            const sampleDuration = sampleBanks[bank] && sampleBanks[bank][sample] ? sampleBanks[bank][sample].duration / rate : 0;
            return Math.max(sampleDuration, adsr, duration, modEnvelope) + delayTail;
        }

        if (event.functionName === "loopSample" || event.functionName === "loopSampleLfo") {
            return Math.max(duration, adsr) + delayTail;
        }

        if (event.functionName === "slideSample") {
            return Math.max(slide, adsr) + delayTail;
        }

        if (event.functionName === "simpleSequence") {
            const amount = Math.max(1, Math.floor(args.amount || 1));
            const waitStep = (args.wait || 0) * bpmUnitSeconds;
            return amount * waitStep + adsr + delayTail;
        }

        return Math.max(adsr, duration, modEnvelope, 0.05) + delayTail;
    }

    // must track createSpace's rt60 formula in engine/shared/audio-helpers.js —
    // a reverb tail rings on after the piece's last event, so a render that
    // doesn't know about it clips the decay
    function roomTailSeconds(size) {
        return 0.5 + size * 7;
    }

    function planOfflineRender(sequence, sampleBanks, options = {}) {
        let cursorMs = 0;
        const planned = sequence.map((event) => {
            cursorMs += event.wait;
            return {
                ...event,
                startsAtSeconds: cursorMs / 1000
            };
        });

        const estimateEnd = planned.reduce((max, event) => {
            const duration = estimateEventDurationSeconds(event, sampleBanks);
            return Math.max(max, event.startsAtSeconds + duration);
        }, 0);

        const roomTail = sequence.reduce((max, event) => {
            if (event.functionName !== "theRoom") {
                return max;
            }
            const size = event.args && event.args.size != null ? event.args.size : 0.6;
            return Math.max(max, roomTailSeconds(size));
        }, 0);

        const tailSeconds = Math.max(options.tailSeconds == null ? 2 : options.tailSeconds, roomTail);
        return {
            planned,
            renderSeconds: Math.max(estimateEnd + tailSeconds, 1)
        };
    }

    return { estimateEventDurationSeconds, planOfflineRender };
});

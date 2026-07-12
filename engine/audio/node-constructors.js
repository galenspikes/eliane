/*
 * Node-side audio node constructors. web-audio-engine exposes the create*()
 * factory style rather than the `new XNode(context, opts)` constructor style the
 * instruments expect, so these thin shims bridge the two. The browser uses the
 * native Web Audio constructors directly instead of this module.
 */
function createNodeConstructors(context) {
    function OscillatorNode(ctx, opts = {}) {
        const node = ctx.createOscillator();
        if (opts.type) node.type = opts.type;
        if (opts.frequency != null) node.frequency.value = opts.frequency;
        return node;
    }

    function GainNode(ctx, opts = {}) {
        const node = ctx.createGain();
        if (opts.gain != null) node.gain.value = opts.gain;
        return node;
    }

    function BiquadFilterNode(ctx, opts = {}) {
        const node = ctx.createBiquadFilter();
        if (opts.type) node.type = opts.type;
        if (opts.frequency != null) node.frequency.value = opts.frequency;
        if (opts.Q != null) node.Q.value = opts.Q;
        return node;
    }

    function DelayNode(ctx, opts = {}) {
        const max = opts.maxDelayTime != null ? opts.maxDelayTime : 1;
        return ctx.createDelay(max);
    }

    // web-audio-engine has no stereo panner node, fallback to passthrough gain.
    function StereoPannerNode(ctx) {
        return ctx.createGain();
    }

    function WaveShaperNode(ctx, opts = {}) {
        const node = ctx.createWaveShaper();
        if (opts.curve) node.curve = opts.curve;
        if (opts.oversample) {
            try {
                node.oversample = opts.oversample;
            } catch {
                // web-audio-engine may not support oversampling; shaping still applies
            }
        }
        return node;
    }

    return {
        OscillatorNode,
        GainNode,
        BiquadFilterNode,
        DelayNode,
        StereoPannerNode,
        WaveShaperNode
    };
}

module.exports = {
    createNodeConstructors
};

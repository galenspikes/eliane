/*
 * Offline (faster-than-realtime) rendering in the browser. Mirrors the Node
 * renderer's approach: plan the timeline with the shared render-plan module,
 * rebind the instrument register to an OfflineAudioContext, dispatch each
 * event at its exact scored time via suspend()/resume(), then encode the
 * rendered buffer with the shared wav encoder. Because this renders with the
 * same Web Audio engine the piece was auditioned on, what you heard is what
 * you get (real stereo pan included).
 */

async function createOfflineFunctionsRegistry(offlineContext){
    //the register is a plain global-defining script; evaluate it in a scope
    //where its ambient symbols point at the offline context instead of the
    //live one (the same trick the Node renderer does with a vm context)
    const source = await fetch("../engine/shared/functions_register.js").then((res) => res.text());
    const helpers = window.elianeAudioHelpers.createAudioHelpers({
        context: offlineContext,
        constructors: { OscillatorNode, GainNode, BiquadFilterNode, DelayNode, StereoPannerNode }
    });
    const factory = new Function(
        "context",
        "analyserLeft",
        "analyserRight",
        "pulseToSeconds",
        "createOSC",
        "createEnvelope",
        "generateWhiteNoise",
        "ringMod",
        "setPan",
        "createSpace",
        "nextFunction",
        "samples",
        "functions",
        `${source}\nreturn functions;`
    );
    return factory(
        offlineContext,
        offlineContext.createAnalyser(),
        offlineContext.createAnalyser(),
        helpers.pulseToSeconds,
        helpers.createOSC,
        helpers.createEnvelope,
        helpers.generateWhiteNoise,
        helpers.ringMod,
        helpers.setPan,
        helpers.createSpace,
        () => {},//offline dispatch is timeline-driven, instruments must not chain
        samples,
        null
    );
}

async function renderScoreOffline(code, options = {}){
    const compiled = elianeCompile(code);
    if(compiled.event_count === 0){
        throw new Error("render: there's nothing to render =(");
    }

    const sampleRate = options.sampleRate || 44100;
    const channels = 2;
    const { planned, renderSeconds } = window.elianeRenderPlan.planOfflineRender(compiled.sequence, samples, {
        tailSeconds: options.tailSeconds
    });

    const offlineContext = new OfflineAudioContext(channels, Math.ceil(renderSeconds * sampleRate), sampleRate);
    const registry = await createOfflineFunctionsRegistry(offlineContext);

    const dispatchAt = new Map();
    planned.forEach((event) => {
        const key = Number(event.startsAtSeconds.toFixed(6));
        if(!dispatchAt.has(key)){
            dispatchAt.set(key, []);
        }
        dispatchAt.get(key).push(event);
    });

    function dispatch(events){
        events.forEach((event) => {
            const fn = registry[event.functionName];
            if(!fn){
                throw new Error(`render: '${event.functionName}' is not a registered function.`);
            }
            fn(null, event.args, event.bpm);
        });
    }

    //an instrument throwing inside a suspend callback must surface as a render
    //error, not stall the render as an unhandled rejection
    let dispatchError = null;
    const suspendTimes = Array.from(dispatchAt.keys())
        .filter((time) => time > 0 && time < renderSeconds)
        .sort((a, b) => a - b);

    //suspends are chained (the next one is only armed from inside the previous
    //one's resolved callback) rather than all fired up front. Pre-arming
    //several suspends at once was observed to corrupt audio specifically when
    //the_room's feedback delay loops were in the graph (silence after the
    //first suspend point, no error/rejection reported) even though it's
    //otherwise tolerated — chaining removes the ambiguity by ensuring only one
    //suspend is ever outstanding, matching the fix already required for the
    //Node renderer's stricter backend.
    function armNextSuspend(index){
        if(index >= suspendTimes.length){
            return;
        }
        const time = suspendTimes[index];
        offlineContext.suspend(time).then(() => {
            try{
                dispatch(dispatchAt.get(time) || []);
            }catch(error){
                dispatchError = dispatchError || error;
            }
            armNextSuspend(index + 1);//arm the next one before resuming past this point
            offlineContext.resume();
        });
    }
    armNextSuspend(0);

    dispatch(dispatchAt.get(0) || []);

    const rendered = await offlineContext.startRendering();
    if(dispatchError){
        throw dispatchError;
    }
    assertFiniteRender(rendered);
    return rendered;
}

//the_room's feedback delay loops can still be driven into non-finite output by
//an unusually loud, many-voice passage even with a conservative feedback gain
//(a known, documented limitation, not fully eliminated). Encoding a NaN/Infinity
//sample to WAV silently rounds it to 0 or clamps it to +-1, producing a
//plausible-looking but wrong file — so this checks and fails loudly instead.
function assertFiniteRender(rendered){
    for(let channel = 0; channel < rendered.numberOfChannels; channel++){
        const data = rendered.getChannelData(channel);
        for(let i = 0; i < data.length; i++){
            if(!Number.isFinite(data[i])){
                throw new Error(
                    "render: this piece produced non-finite audio output, likely from the_room's reverb " +
                    "under an unusually loud or dense passage — try lowering amplitude/mix, or splitting " +
                    "the room-heavy section into its own render."
                );
            }
        }
    }
}

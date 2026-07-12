/* AUDIO CONTEXT + UI METERS + HELPER WIRING */

const context = new AudioContext(); //global audio context

/*
    Master output chain (monitoring safety, "be careful with your ears"):
    everything the instruments send to `context.destination` actually flows
    masterVolume --> masterLimiter --> the speakers. The instruments stay
    untouched — they keep connecting to `context.destination` — because we
    shadow the instance's `destination` property so it points at the chain's
    input. The limiter and volume are monitoring-only: offline renders
    (browser render button, Node renderer) stay unprocessed signal.
*/
const hardwareDestination = context.destination;
const masterVolume = new GainNode(context, { gain : 1 });
const masterLimiter = new DynamicsCompressorNode(context, {
    threshold : -3, //dB where limiting starts
    knee : 0,
    ratio : 20, //essentially a brick wall
    attack : 0.003,
    release : 0.25
});
masterVolume.connect(masterLimiter).connect(hardwareDestination);
Object.defineProperty(context, "destination", { value : masterVolume, configurable : true });

/*
    the_room (engine/shared/functions_register.js) re-shadows context.destination
    to route the rest of a score through a reverb bus, and that shadow is meant
    to persist across a piece's own re-entrances. But it must NOT leak into a
    later, unrelated play of a different (dry) score — so every fresh play call
    resets destination back to the master chain first; a the_room call in the
    new score re-shadows it again from there.
*/
function resetRoom(){
    Object.defineProperty(context, "destination", { value : masterVolume, configurable : true });
    delete context.__elianeRoomDownstream;
}

//meter stuff for UI
const analyserLeft = context.createAnalyser(); //extract total amplitude from it
analyserLeft.fftSize = 512; // size of the FFT "window" we snapshot
const analyserRight = context.createAnalyser();
analyserRight.fftSize = 512;

/*
    Audio helpers (pulseToSeconds, createOSC, createEnvelope, generateWhiteNoise,
    ringMod, setPan, createSpace) come from the shared engine factory so the
    browser and the Node renderer share one implementation. The browser feeds it
    the native Web Audio node constructors; the only difference between targets
    lives here.
*/
const { pulseToSeconds, createOSC, createEnvelope, generateWhiteNoise, ringMod, setPan, createSpace } =
    window.elianeAudioHelpers.createAudioHelpers({
        context,
        constructors: { OscillatorNode, GainNode, BiquadFilterNode, DelayNode, StereoPannerNode }
    });

// core (non sound) utilities, e.g. a_z_rotate, registered into the shared utilities array;
// getVariables reads the live binding because the interpreter rebinds `variables` per compile
window.elianeCoreUtilities.registerCoreUtilities({ utilities, getVariables: () => variables });

//helper to calculate RMS amplitude for the meters
function calculateRMS(data) {
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
        sum += data[i] * data[i]; //accumulate the squares of each sample
    }
    return Math.sqrt(sum / data.length);
}

/* this function will handle the UI meters */
function updateAmplitudeDisplay() {
    const bufferLength = analyserLeft.fftSize; //both are the same size
    const leftChannelData = new Float32Array(bufferLength);
    const rightChannelData = new Float32Array(bufferLength);
    analyserLeft.getFloatTimeDomainData(leftChannelData);
    analyserRight.getFloatTimeDomainData(rightChannelData);

    const leftAmplitude = Math.floor(calculateRMS(leftChannelData) * 10);
    const rightAmplitude = Math.floor(calculateRMS(rightChannelData) * 10);

    metersLeft.forEach((meter, i) => (meter.className = i < leftAmplitude ? "visible" : ""));
    metersRight.forEach((meter, i) => (meter.className = i < rightAmplitude ? "visible" : ""));
    requestAnimationFrame(updateAmplitudeDisplay);
}
updateAmplitudeDisplay(); //go! go!! go!!!

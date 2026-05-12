function createBrowserAudioAdapter() {
    return {
        context,
        analyserLeft,
        analyserRight,
        helpers: {
            pulseToSeconds,
            createOSC,
            createEnvelope,
            generateWhiteNoise,
            ringMod,
            setPan
        }
    };
}

if (typeof window !== "undefined") {
    window.createBrowserAudioAdapter = createBrowserAudioAdapter;
}

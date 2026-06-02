/*
 * Encode a rendered AudioBuffer into a WAV file Buffer. Shared by the render CLI
 * and the library API so the encoding path lives in one place.
 */
const WavEncoder = require("wav-encoder");

async function encodeWav(audioBuffer) {
    const channelData = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
        channelData.push(audioBuffer.getChannelData(i));
    }

    const wavData = await WavEncoder.encode({
        sampleRate: audioBuffer.sampleRate,
        channelData
    });
    return Buffer.from(wavData);
}

module.exports = {
    encodeWav
};

/*
 * Encode a rendered AudioBuffer into a 16-bit PCM WAV. Shared by the render
 * CLI, the library API and the browser's render button, so the encoding path
 * lives in one place — dependency-free on purpose. Loads as a CommonJS module
 * in Node and attaches to window.elianeWavEncode in the browser.
 */
(function (factory) {
    const api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (typeof window !== "undefined") {
        window.elianeWavEncode = api;
    }
})(function () {
    function encodeWavArrayBuffer(audioBuffer) {
        const channels = audioBuffer.numberOfChannels;
        const sampleRate = audioBuffer.sampleRate;
        const frames = audioBuffer.length;
        const channelData = [];
        for (let channel = 0; channel < channels; channel++) {
            channelData.push(audioBuffer.getChannelData(channel));
        }

        const bytesPerSample = 2;
        const blockAlign = channels * bytesPerSample;
        const dataSize = frames * blockAlign;
        const buffer = new ArrayBuffer(44 + dataSize);
        const view = new DataView(buffer);

        function writeAscii(offset, text) {
            for (let i = 0; i < text.length; i++) {
                view.setUint8(offset + i, text.charCodeAt(i));
            }
        }

        writeAscii(0, "RIFF");
        view.setUint32(4, 36 + dataSize, true);
        writeAscii(8, "WAVE");
        writeAscii(12, "fmt ");
        view.setUint32(16, 16, true); // fmt chunk size
        view.setUint16(20, 1, true); // PCM
        view.setUint16(22, channels, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * blockAlign, true);
        view.setUint16(32, blockAlign, true);
        view.setUint16(34, 16, true); // bits per sample
        writeAscii(36, "data");
        view.setUint32(40, dataSize, true);

        let offset = 44;
        for (let frame = 0; frame < frames; frame++) {
            for (let channel = 0; channel < channels; channel++) {
                const clamped = Math.max(-1, Math.min(1, channelData[channel][frame]));
                view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
                offset += bytesPerSample;
            }
        }
        return buffer;
    }

    // async and Buffer-returning in Node for compatibility with existing callers
    async function encodeWav(audioBuffer) {
        const arrayBuffer = encodeWavArrayBuffer(audioBuffer);
        return typeof Buffer !== "undefined" ? Buffer.from(arrayBuffer) : arrayBuffer;
    }

    return { encodeWav, encodeWavArrayBuffer };
});

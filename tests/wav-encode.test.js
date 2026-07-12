const test = require("node:test");
const assert = require("node:assert/strict");
const { encodeWav, encodeWavArrayBuffer } = require("../engine/shared/wav-encode");

function fakeAudioBuffer(channelArrays, sampleRate) {
    return {
        numberOfChannels: channelArrays.length,
        sampleRate,
        length: channelArrays[0].length,
        getChannelData: (channel) => channelArrays[channel]
    };
}

test("encodeWavArrayBuffer writes a valid 16-bit PCM WAV header", () => {
    const buffer = fakeAudioBuffer([new Float32Array([0, 0.5]), new Float32Array([0, -0.5])], 8000);
    const view = new DataView(encodeWavArrayBuffer(buffer));
    const ascii = (offset, length) =>
        Array.from({ length }, (_, i) => String.fromCharCode(view.getUint8(offset + i))).join("");

    assert.equal(ascii(0, 4), "RIFF");
    assert.equal(ascii(8, 4), "WAVE");
    assert.equal(ascii(12, 4), "fmt ");
    assert.equal(view.getUint16(20, true), 1); // PCM
    assert.equal(view.getUint16(22, true), 2); // channels
    assert.equal(view.getUint32(24, true), 8000); // sample rate
    assert.equal(view.getUint16(34, true), 16); // bit depth
    assert.equal(ascii(36, 4), "data");
    assert.equal(view.getUint32(40, true), 2 * 2 * 2); // frames * channels * bytes
});

test("samples are interleaved, scaled and clamped", () => {
    const buffer = fakeAudioBuffer([new Float32Array([1, 2]), new Float32Array([-1, -2])], 8000);
    const view = new DataView(encodeWavArrayBuffer(buffer));
    assert.equal(view.getInt16(44, true), 0x7fff); // L frame 0: full scale positive
    assert.equal(view.getInt16(46, true), -0x8000); // R frame 0: full scale negative
    assert.equal(view.getInt16(48, true), 0x7fff); // L frame 1: clamped from 2
    assert.equal(view.getInt16(50, true), -0x8000); // R frame 1: clamped from -2
});

test("encodeWav returns a Node Buffer with the same bytes", async () => {
    const buffer = fakeAudioBuffer([new Float32Array([0.25])], 44100);
    const encoded = await encodeWav(buffer);
    assert.ok(Buffer.isBuffer(encoded));
    assert.equal(encoded.length, 44 + 2);
    assert.equal(encoded.toString("ascii", 0, 4), "RIFF");
});

import fs from 'node:fs';

export interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  dataOffset: number;
  dataSize: number;
  durationSec: number;
}

/** Minimal RIFF/WAVE reader. Supports PCM 8/16/24/32-bit and float32. */
export function parseWavBuffer(buf: Buffer): WavInfo {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Not a RIFF/WAVE file');
  }
  let offset = 12;
  let channels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      channels = buf.readUInt16LE(body + 2) || 1;
      sampleRate = buf.readUInt32LE(body + 4) || 24000;
      bitsPerSample = buf.readUInt16LE(body + 14) || 16;
    } else if (id === 'data') {
      dataOffset = body;
      dataSize = Math.min(size, buf.length - body);
      break;
    }
    offset = body + size + (size % 2);
  }
  if (dataOffset < 0 || dataSize <= 0) throw new Error('WAV file has no data chunk');
  const bytesPerSec = (sampleRate * channels * bitsPerSample) / 8;
  return {
    sampleRate,
    channels,
    bitsPerSample,
    dataOffset,
    dataSize,
    durationSec: dataSize / bytesPerSec,
  };
}

export function parseWavFile(file: string): WavInfo {
  return parseWavBuffer(fs.readFileSync(file));
}

/** Decode a PCM WAV buffer into mono float samples (first channel). */
export function decodeWavMono(buf: Buffer): { samples: Float32Array; sampleRate: number } {
  const info = parseWavBuffer(buf);
  const { bitsPerSample, channels, dataOffset, dataSize, sampleRate } = info;
  const bytesPerSample = bitsPerSample / 8;
  const frames = Math.floor(dataSize / (bytesPerSample * channels));
  const out = new Float32Array(frames);
  const step = bytesPerSample * channels;
  for (let i = 0; i < frames; i++) {
    const p = dataOffset + i * step;
    let v = 0;
    if (bitsPerSample === 16) v = buf.readInt16LE(p) / 32768;
    else if (bitsPerSample === 24) v = buf.readIntLE(p, 3) / 8388608;
    else if (bitsPerSample === 32) {
      v = buf.readInt32LE(p) / 2147483648;
    } else if (bitsPerSample === 8) v = (buf.readUInt8(p) - 128) / 128;
    out[i] = v;
  }
  return { samples: out, sampleRate };
}

export function encodeWavMono(samples: Float32Array, sampleRate: number): Buffer {
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

export function writeWavMonoFile(file: string, samples: Float32Array, sampleRate: number): void {
  fs.writeFileSync(file, encodeWavMono(samples, sampleRate));
}

export function resampleLinear(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const outLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(input.length - 1, i0 + 1);
    const f = pos - i0;
    out[i] = (input[i0] ?? 0) * (1 - f) + (input[i1] ?? 0) * f;
  }
  return out;
}

/** Soft limiter to keep synthesized audio inside [-1, 1] musically. */
export function softClip(x: number): number {
  return Math.tanh(x * 1.15) / Math.tanh(1.15);
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

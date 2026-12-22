import fs from 'node:fs';
import path from 'node:path';

export function readWavHeader(filePath: string): { sampleRate: number; channels: number; bitsPerSample: number; dataOffset: number; dataSize: number } {
  const buf = fs.readFileSync(filePath);
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  let dataOffset = 44;
  let dataSize = buf.length - 44;
  // Find 'data' chunk
  for (let i = 12; i < buf.length - 8; i++) {
    if (buf.toString('ascii', i, i + 4) === 'data') {
      dataSize = buf.readUInt32LE(i + 4);
      dataOffset = i + 8;
      break;
    }
  }
  return { sampleRate, channels, bitsPerSample, dataOffset, dataSize };
}

export function wavDuration(filePath: string): number {
  const { sampleRate, dataSize, channels, bitsPerSample } = readWavHeader(filePath);
  const bytesPerSample = (bitsPerSample / 8) * channels;
  return dataSize / (sampleRate * bytesPerSample);
}

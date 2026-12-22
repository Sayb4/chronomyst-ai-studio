import fs from 'node:fs';
import path from 'node:path';
import type { SfxKind } from '../../shared/types';
import { ROOT, SFX_DIR, ensureDirs } from '../config';
import { encodeWavMono, mulberry32, softClip, writeWavMonoFile } from './wav';

export const SFX_KINDS: SfxKind[] = ['whoosh', 'boom', 'shimmer', 'page', 'pulse', 'chime', 'storm'];
export const SFX_VOLUME: Record<SfxKind, number> = {
  whoosh: 0.32,
  boom: 0.5,
  shimmer: 0.24,
  page: 0.3,
  pulse: 0.32,
  chime: 0.34,
  storm: 0.36,
};

export const MUSIC_MOODS = ['mystery', 'somber', 'adventure', 'wonder'] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

interface MoodConfig {
  root: number;
  chords: number[][];
  chordDur: number;
  bellEvery: number;
  pulsePeriod: number;
  pulseAmp: number;
  padAmp: number;
  droneAmp: number;
}

const MOODS: Record<MusicMood, MoodConfig> = {
  mystery: {
    root: 73.42, // D2
    chords: [
      [146.83, 174.61, 220.0], // Dm
      [116.54, 146.83, 174.61], // Bb
      [98.0, 116.54, 146.83], // Gm
      [110.0, 138.59, 164.81], // A
    ],
    chordDur: 8,
    bellEvery: 6.5,
    pulsePeriod: 1.05,
    pulseAmp: 0.13,
    padAmp: 0.078,
    droneAmp: 0.2,
  },
  somber: {
    root: 65.41, // C2
    chords: [
      [130.81, 155.56, 196.0], // Cm
      [103.83, 130.81, 155.56], // Ab
      [87.31, 103.83, 130.81], // Fm
      [98.0, 123.47, 146.83], // G
    ],
    chordDur: 9,
    bellEvery: 9,
    pulsePeriod: 1.35,
    pulseAmp: 0.1,
    padAmp: 0.085,
    droneAmp: 0.21,
  },
  adventure: {
    root: 98.0, // G2
    chords: [
      [164.81, 196.0, 246.94], // Em
      [130.81, 164.81, 196.0], // C
      [98.0, 123.47, 146.83], // G
      [146.83, 185.0, 220.0], // D
    ],
    chordDur: 6,
    bellEvery: 5,
    pulsePeriod: 0.8,
    pulseAmp: 0.15,
    padAmp: 0.075,
    droneAmp: 0.17,
  },
  wonder: {
    root: 110.0, // A2
    chords: [
      [110.0, 130.81, 164.81], // Am
      [87.31, 110.0, 130.81], // F
      [130.81, 164.81, 196.0], // C
      [98.0, 123.47, 146.83], // G
    ],
    chordDur: 8,
    bellEvery: 4.2,
    pulsePeriod: 1.2,
    pulseAmp: 0.08,
    padAmp: 0.085,
    droneAmp: 0.16,
  },
};

/**
 * Synthesize an original ambient documentary score to a mono WAV. No samples,
 * no third-party music, no licensing obligations. Written in chunks so long
 * videos (up to 30 minutes) use little memory.
 */
export function writeMusicWav(file: string, durationSec: number, mood: MusicMood = 'mystery', sampleRate = 32000): void {
  ensureDirs();
  const cfg = MOODS[mood] ?? MOODS.mystery;
  const dur = Math.max(1, durationSec);
  const totalSamples = Math.ceil(dur * sampleRate);
  const dataSize = totalSamples * 2;
  const fd = fs.openSync(file, 'w');
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);
  fs.writeSync(fd, header);

  const rand = mulberry32(mood.split('').reduce((a, c) => a + c.charCodeAt(0), 7));
  const bellScale = [0, 3, 5, 7, 10, 12, 15, 17]; // minor pentatonic-ish semitones
  interface Bell {
    start: number;
    end: number;
    freq: number;
    amp: number;
  }
  const bells: Bell[] = [];
  let nextBell = 2.5;
  function addBell(at: number) {
    const semis = bellScale[Math.floor(rand() * bellScale.length)];
    const octave = rand() > 0.55 ? 4 : 2;
    const freq = cfg.root * octave * Math.pow(2, semis / 12);
    bells.push({ start: at, end: at + 4.2, freq, amp: 0.055 + rand() * 0.04 });
  }
  addBell(1.6);

  const chunkSamples = sampleRate * 2;
  const fadeIn = Math.min(2.2, dur * 0.15);
  const fadeOut = Math.min(3.5, dur * 0.2);
  const chordCount = cfg.chords.length;
  const twoPi = Math.PI * 2;

  for (let start = 0; start < totalSamples; start += chunkSamples) {
    const count = Math.min(chunkSamples, totalSamples - start);
    const samples = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const t = (start + i) / sampleRate;
      while (t >= nextBell) {
        addBell(nextBell);
        nextBell += cfg.bellEvery * (0.75 + rand() * 0.5);
      }
      const chordPos = t / cfg.chordDur;
      const chordIndex = Math.floor(chordPos) % chordCount;
      const chordT = t - Math.floor(chordPos) * cfg.chordDur;
      const chord = cfg.chords[chordIndex];
      // Smooth pad envelope inside each chord (1.6 s fade in, 2.2 s fade out).
      const envIn = Math.min(1, chordT / 1.6);
      const envOut = Math.min(1, (cfg.chordDur - chordT) / 2.2);
      const chordEnv = Math.max(0, Math.min(envIn, envOut));
      const swell = 0.8 + 0.2 * Math.sin(twoPi * 0.07 * t);

      let pad = 0;
      for (let c = 0; c < chord.length; c++) {
        const f = chord[c];
        const detune = 1 + 0.0018 * Math.sin(twoPi * 0.11 * t + c * 1.7);
        pad += Math.sin(twoPi * f * t) * 0.62 + Math.sin(twoPi * f * detune * t + c) * 0.28 + Math.sin(twoPi * 2 * f * t + c) * 0.1;
      }
      pad *= cfg.padAmp * chordEnv * swell;

      const drone =
        cfg.droneAmp *
        (Math.sin(twoPi * cfg.root * t) * (0.72 + 0.28 * Math.sin(twoPi * 0.045 * t)) +
          0.36 * Math.sin(twoPi * cfg.root * 1.5 * t + 0.6) * (0.6 + 0.4 * Math.sin(twoPi * 0.031 * t + 1.3)));

      // Slow heartbeat pulse.
      const pt = t % cfg.pulsePeriod;
      const pulse = cfg.pulseAmp * Math.exp(-7 * pt) * Math.sin(twoPi * 52 * pt) * (pt < 0.75 ? 1 : 0);

      let bellSum = 0;
      for (let b = bells.length - 1; b >= 0; b--) {
        const bell = bells[b];
        if (t < bell.start) continue;
        if (t > bell.end) {
          bells.splice(b, 1);
          continue;
        }
        const bt = t - bell.start;
        const decay = Math.exp(-1.35 * bt);
        bellSum +=
          bell.amp *
          decay *
          (Math.sin(twoPi * bell.freq * bt) + 0.35 * Math.sin(twoPi * bell.freq * 2.01 * bt) + 0.18 * Math.sin(twoPi * bell.freq * 3.02 * bt));
      }

      let master = 1;
      if (t < fadeIn) master = t / fadeIn;
      if (dur - t < fadeOut) master = Math.max(0, (dur - t) / fadeOut);
      samples[i] = softClip((pad + drone + pulse + bellSum) * master);
    }
    const buf = Buffer.alloc(count * 2);
    for (let i = 0; i < count; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2);
    fs.writeSync(fd, buf);
  }
  fs.closeSync(fd);
}

function noise(rand: () => number): number {
  return rand() * 2 - 1;
}

/** Synthesize one short sound effect at 44.1 kHz mono. */
export function synthesizeSfx(kind: SfxKind): Float32Array {
  const sr = 44100;
  const rand = mulberry32(1000 + kind.length * 37);
  const durMap: Record<SfxKind, number> = { whoosh: 1.1, boom: 1.8, shimmer: 1.8, page: 0.6, pulse: 1.0, chime: 2.4, storm: 3.0 };
  const dur = durMap[kind];
  const n = Math.ceil(dur * sr);
  const out = new Float32Array(n);
  let lp = 0;
  let lp2 = 0;
  const twoPi = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const p = t / dur;
    let s = 0;
    switch (kind) {
      case 'whoosh': {
        const env = Math.pow(Math.sin(Math.PI * Math.min(1, p)), 1.6) * (1 - 0.3 * p);
        const cutoff = 0.02 + 0.25 * Math.sin(Math.PI * p);
        lp += cutoff * (noise(rand) - lp);
        lp2 += 0.02 * (lp - lp2);
        s = (lp * 0.75 + lp2 * 0.7) * env * 0.8;
        break;
      }
      case 'boom': {
        const f = 78 * Math.exp(-t * 1.4) + 32;
        const env = Math.exp(-t * 2.6);
        lp += 0.06 * (noise(rand) - lp);
        s = Math.sin(twoPi * f * t + Math.sin(twoPi * 0.5 * t)) * env * 0.9 + lp * Math.exp(-t * 12) * 0.9;
        break;
      }
      case 'shimmer': {
        const notes = [1046.5, 1318.5, 1568.0, 2093.0];
        for (let k = 0; k < notes.length; k++) {
          const start = 0.12 * k;
          if (t < start) continue;
          const bt = t - start;
          s += Math.sin(twoPi * notes[k] * bt) * Math.exp(-bt * 3.2) * 0.22;
        }
        s += Math.sin(twoPi * 4186 * t) * Math.exp(-t * 6) * 0.05;
        break;
      }
      case 'page': {
        const grains = 3;
        const env = Math.pow(Math.sin(Math.PI * Math.min(1, p)), 1.2);
        const grain = 0.5 + 0.5 * Math.sin(twoPi * (8 + 5 * Math.sin(twoPi * 2.1 * t)) * t);
        lp += (0.12 + 0.1 * grain) * (noise(rand) - lp);
        s = lp * env * grain * (1 - 0.2 * p) * 1.15;
        break;
      }
      case 'pulse': {
        const env = Math.exp(-t * 5.5);
        s = Math.sin(twoPi * 55 * t) * env * 0.85 + Math.sin(twoPi * 110 * t) * env * 0.2;
        break;
      }
      case 'chime': {
        const partials: [number, number, number][] = [
          [523.25, 0.55, 1.4],
          [659.25, 0.4, 1.2],
          [783.99, 0.38, 1.0],
          [1046.5, 0.2, 1.6],
        ];
        for (const [f, amp, decay] of partials) {
          s += Math.sin(twoPi * f * t) * Math.exp(-t * decay) * amp;
        }
        s *= 0.55;
        break;
      }
      case 'storm': {
        lp += 0.018 * (noise(rand) - lp);
        lp2 += 0.004 * (lp - lp2);
        const rumble = Math.sin(twoPi * (42 + 4 * Math.sin(t * 1.3)) * t) * (0.5 + 0.5 * Math.sin(t * 2.2));
        const env = Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 1.1);
        s = (lp2 * 4.2 + lp * 0.35 + rumble * 0.38) * env * (0.8 + 0.2 * Math.sin(t * 1.7));
        break;
      }
    }
    out[i] = softClip(s);
  }
  // Ensure clean ends.
  const fade = Math.min(n, 400);
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[n - 1 - i] *= i / fade;
  }
  return out;
}

export function ensureSfxAssets(): void {
  ensureDirs();
  for (const kind of SFX_KINDS) {
    const file = path.join(SFX_DIR, `${kind}.wav`);
    if (!fs.existsSync(file) || fs.statSync(file).size < 100) {
      writeWavMonoFile(file, synthesizeSfx(kind), 44100);
    }
  }
}

export function sfxPath(kind: SfxKind): string {
  ensureSfxAssets();
  return path.join(SFX_DIR, `${kind}.wav`);
}

export const MUSIC_LICENSE = 'Original procedural score synthesized by ChronoMyst (no third-party samples)';
export const ROOT_DIR = ROOT;

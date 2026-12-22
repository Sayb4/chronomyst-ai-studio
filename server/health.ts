import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, DATA_DIR } from './config';

export function gatherHealth(force = false): any {
  const ffmpeg = { name: 'ffmpeg', available: false, detail: 'not checked', url: undefined, models: undefined };
  try {
    const bin = 'ffmpeg';
    const out = execFileSync(bin, ['-version'], { encoding: 'utf8', timeout: 5000 });
    ffmpeg.available = true;
    ffmpeg.detail = out.split('\n')[0];
  } catch {
    ffmpeg.available = false;
    ffmpeg.detail = 'ffmpeg not found on PATH';
  }
  return {
    app: 'ChronoMyst AI Studio',
    version: '1.0.0',
    time: new Date().toISOString(),
    platform: process.platform,
    ffmpeg,
    ollama: { name: 'ollama', available: false, detail: 'not checked' },
    kokoro: { name: 'kokoro', available: false, detail: 'not checked' },
    whisper: { name: 'whisper', available: false, detail: 'not checked' },
    browser: { name: 'browser', available: false, detail: 'not checked' },
    settings: {},
  };
}

export function clearHealthCache(): void {}

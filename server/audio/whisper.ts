import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

export interface WhisperResult {
  text: string;
  segments: Array<{ start: number; end: number; text: string }>;
}

export function transcribeWithWhisper(audioPath: string, model = 'base'): WhisperResult | null {
  try {
    const outDir = path.dirname(audioPath);
    const outPath = path.join(outDir, 'whisper-output.json');
    execSync(`whisper ${audioPath} --model ${model} --output_format json --output_dir ${outDir}`, { stdio: 'pipe' });
    if (fs.existsSync(outPath)) {
      const data = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      return { text: data.text || '', segments: data.segments || [] };
    }
  } catch (err) {
    console.error('Whisper transcription failed:', err);
  }
  return null;
}

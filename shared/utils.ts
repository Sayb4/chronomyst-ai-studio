import { FPS, MAX_DURATION_SEC, MIN_DURATION_SEC } from './types';
import type { Cue, NarrationClip, Scene, SceneTiming } from './types';

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampDuration(seconds: number): number {
  const n = Number.isFinite(seconds) ? Math.round(seconds) : 60;
  return clamp(n, MIN_DURATION_SEC, MAX_DURATION_SEC);
}

export function uid(prefix = 'id'): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return `${prefix}_${c.randomUUID().slice(0, 8)}`;
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'untitled';
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function timeline(scenes: Scene[]): { startSec: number; endSec: number; totalSec: number }[] {
  let cursor = 0;
  return scenes.map((scene) => {
    const startSec = cursor;
    cursor += Math.max(0.5, scene.durationSec);
    return { startSec, endSec: cursor, totalSec: cursor };
  });
}

export function totalDuration(scenes: Scene[]): number {
  return round2(scenes.reduce((sum, s) => sum + Math.max(0.5, s.durationSec), 0));
}

export function sceneTimings(scenes: Scene[]): SceneTiming[] {
  let cursor = 0;
  return scenes.map((scene, index) => {
    const startSec = cursor;
    const dur = Math.max(0.5, scene.durationSec);
    cursor += dur;
    return {
      scene,
      index,
      startSec,
      endSec: cursor,
      startFrame: Math.round(startSec * FPS),
      endFrame: Math.round(cursor * FPS),
    };
  });
}

/**
 * Split narration text into readable caption chunks. Keeps sentences intact where
 * possible and targets 5-8 words per cue.
 */
export function splitCaptionChunks(text: string, maxWords = 8): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?…]+[.!?…]+["”']?|[^.!?…]+$/g) ?? [clean];
  const chunks: string[] = [];
  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    const words = sentence.split(' ');
    if (words.length <= maxWords) {
      chunks.push(sentence);
      continue;
    }
    // Split long sentences at commas/semicolons near the word limit.
    const parts = sentence.split(/(?<=[,;:—])\s+/);
    let current = '';
    for (const part of parts) {
      const candidate = current ? `${current} ${part}` : part;
      if (wordCount(candidate) > maxWords && current) {
        chunks.push(current.trim());
        current = part;
      } else {
        current = candidate;
      }
    }
    if (current.trim()) {
      const remaining = current.trim().split(' ');
      if (remaining.length > maxWords + 3) {
        for (let i = 0; i < remaining.length; i += maxWords) {
          chunks.push(remaining.slice(i, i + maxWords).join(' '));
        }
      } else {
        chunks.push(current.trim());
      }
    }
  }
  return chunks;
}

/**
 * Build caption cues that are synchronized to the real narration clip duration.
 * Each scene's clip starts at the scene start (plus a small lead-in in the film).
 * Chunk boundaries are weighted by character count, which tracks speech duration well.
 */
export function buildTimedCues(
  scenes: Scene[],
  clips: Pick<NarrationClip, 'sceneId' | 'durationSec'>[],
  leadInSec = 0.25,
): Cue[] {
  const clipByScene = new Map(clips.map((c) => [c.sceneId, c]));
  let cursor = 0;
  const cues: Cue[] = [];
  for (const scene of scenes) {
    const sceneDur = Math.max(0.5, scene.durationSec);
    const clip = clipByScene.get(scene.id);
    const speechStart = cursor + leadInSec;
    const available = Math.max(1, sceneDur - leadInSec - 0.3);
    const speechDur = clip ? Math.min(clip.durationSec, available) : available;
    const chunks = splitCaptionChunks(scene.narration);
    const weights = chunks.map((c) => Math.max(8, c.replace(/\s/g, '').length + 3));
    const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
    let t = speechStart;
    chunks.forEach((chunk, i) => {
      const d = (weights[i] / totalWeight) * speechDur;
      cues.push({
        id: `${scene.id}_cue_${i}`,
        sceneId: scene.id,
        startSec: round2(t),
        endSec: round2(t + d),
        text: chunk,
      });
      t += d;
    });
    cursor += sceneDur;
  }
  return cues;
}

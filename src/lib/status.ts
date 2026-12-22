import type { HealthInfo, Project, RenderStatus } from '../../shared/types';

export const ACTIVE_RENDER_STATUSES: RenderStatus[] = ['queued', 'preparing-audio', 'bundling', 'rendering', 'encoding'];

export function renderIsActive(status: RenderStatus | undefined): boolean {
  return Boolean(status && ACTIVE_RENDER_STATUSES.includes(status));
}

export interface AudioFreshness {
  fresh: boolean;
  reasons: string[];
}

export function audioFreshness(project: Project): AudioFreshness {
  const reasons: string[] = [];
  const audio = project.audio;
  if (!project.scenes.length) return { fresh: false, reasons: ['No scenes yet.'] };
  if (!audio.narration.length) reasons.push('Narration has not been generated.');
  else {
    if (audio.narration.length !== project.scenes.length) reasons.push('Narration does not match the current scene count.');
    for (const scene of project.scenes) {
      const clip = audio.narration.find((c) => c.sceneId === scene.id);
      if (!clip) {
        reasons.push(`Scene “${scene.title}” has no narration clip.`);
        break;
      }
      if (clip.text.replace(/\s+/g, ' ').trim() !== scene.narration.replace(/\s+/g, ' ').trim()) {
        reasons.push('A scene narration was edited after audio was generated.');
        break;
      }
    }
  }
  if (!audio.subtitles.length) reasons.push('Subtitles have not been generated.');
  if (!audio.music) reasons.push('Background music has not been generated.');
  else if (Math.abs(audio.music.durationSec - project.durationSec) > 0.6) reasons.push('The music length no longer matches the timeline.');
  return { fresh: reasons.length === 0, reasons };
}

export function renderStatusLabel(status: RenderStatus): string {
  switch (status) {
    case 'queued':
      return 'Queued';
    case 'preparing-audio':
      return 'Preparing audio';
    case 'bundling':
      return 'Bundling film';
    case 'rendering':
      return 'Rendering frames';
    case 'encoding':
      return 'Encoding MP4';
    case 'done':
      return 'Rendered';
    case 'error':
      return 'Render failed';
    default:
      return 'Not rendered';
  }
}

export function renderStatusBadge(status: RenderStatus): 'gold' | 'ok' | 'warn' | 'bad' | 'muted' | 'blue' {
  if (status === 'done') return 'ok';
  if (status === 'error') return 'bad';
  if (status === 'idle') return 'muted';
  return 'warn';
}

export function voiceOptions(health: HealthInfo | null): string[] {
  const fallback = ['bm_george', 'am_michael', 'am_adam', 'bm_lewis', 'am_onyx', 'af_heart', 'bf_emma', 'af_bella'];
  const fromHealth = health?.kokoro.available ? health.kokoro.models ?? [] : [];
  const list = fromHealth.length ? fromHealth : fallback;
  return [...new Set(list)];
}


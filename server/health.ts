import { execSync } from 'node:child_process';

export interface HealthStatus {
  ffmpeg: boolean;
  kokoro: boolean;
  whisper: boolean;
  ollama: boolean;
}

export function checkHealth(): HealthStatus {
  let ffmpeg = false;
  let kokoro = false;
  let whisper = false;
  let ollama = false;
  try { execSync('ffmpeg -version', { stdio: 'pipe' }); ffmpeg = true; } catch {}
  try { execSync('curl -s http://localhost:8880/health', { stdio: 'pipe' }); kokoro = true; } catch {}
  try { execSync('whisper --version', { stdio: 'pipe' }); whisper = true; } catch {}
  try { execSync('curl -s http://localhost:11434/api/tags', { stdio: 'pipe' }); ollama = true; } catch {}
  return { ffmpeg, kokoro, whisper, ollama };
}

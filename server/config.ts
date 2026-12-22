import fs from 'node:fs';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';
export const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, 'data');
export const DIST_DIR = path.join(ROOT, 'dist');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const PROJECTS_DIR = path.join(DATA_DIR, 'projects');
export const BATCH_DIR = path.join(DATA_DIR, 'batches');
export const LIBRARY_DIR = path.join(DATA_DIR, 'library');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');
export const SFX_DIR = path.join(PUBLIC_DIR, 'sfx');
export const IS_PROD = process.env.NODE_ENV === 'production';
export const RENDER_ORIGIN = process.env.RENDER_ORIGIN || 'http://localhost:' + (process.env.API_PORT || process.env.PORT || '8787');
export const FFMPEG_PATH = process.env.FFMPEG_PATH || ffmpeg || 'ffmpeg';
const venvPython = path.join(ROOT, '.venv', ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));
export const PYTHON_BIN = process.env.PYTHON_BIN || (fs.existsSync(venvPython) ? venvPython : process.platform === 'win32' ? 'python' : 'python3');
export const WHISPER_SCRIPT = path.join(ROOT, 'tools', 'whisper_transcribe.py');

export function ensureDirs(): void {
  for (const dir of [DATA_DIR, DIST_DIR, PUBLIC_DIR, PROJECTS_DIR, BATCH_DIR, LIBRARY_DIR, TMP_DIR, SFX_DIR]) fs.mkdirSync(dir, { recursive: true });
}

export const API_PORT = Number(process.env.API_PORT || process.env.PORT || 8787);
export const PORT = Number(process.env.PORT || 3000);

export function loadSettings(): any {
  const file = path.join(DATA_DIR, 'settings.json');
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
}

export function saveSettings(settings: any): any {
  const file = path.join(DATA_DIR, 'settings.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(settings, null, 2));
  return settings;
}

export function sanitizeSettings(raw: any, current: any): any {
  return { ...current, ...raw };
}



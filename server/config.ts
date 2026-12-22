import fs from 'node:fs';
import path from 'node:path';
import { ROOT, DATA_DIR, DIST_DIR, IS_PROD } from './config';

export function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });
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

export { ROOT, DATA_DIR, DIST_DIR, IS_PROD };

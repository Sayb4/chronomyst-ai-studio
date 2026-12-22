import path from 'node:path';
import fs from 'node:fs';

export const PORT = parseInt(process.env.PORT || '8787', 10);
export const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
export const PROJECTS_DIR = path.join(DATA_DIR, 'projects');
export const LIBRARY_DIR = path.join(DATA_DIR, 'library');
export const BATCH_DIR = path.join(DATA_DIR, 'batch');
export const TMP_DIR = path.join(DATA_DIR, 'tmp');

export function ensureDirs(): void {
  for (const dir of [DATA_DIR, PROJECTS_DIR, LIBRARY_DIR, BATCH_DIR, TMP_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

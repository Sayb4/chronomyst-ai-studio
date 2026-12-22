import fs from 'node:fs';
import path from 'node:path';
import type {
  BatchJob,
  CharacterDesign,
  Project,
  ProjectSummary,
  ThumbnailState,
} from '../shared/types';
import { SEED_CHARACTERS, characterWithDefaults } from '../shared/characters';
import {
  BATCH_DIR,
  DATA_DIR,
  LIBRARY_DIR,
  PROJECTS_DIR,
  TMP_DIR,
  ensureDirs,
} from './config';

const ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const CHARACTERS_FILE = path.join(LIBRARY_DIR, 'characters.json');

export function isValidId(id: string): boolean {
  return ID_RE.test(id);
}

export function projectDir(id: string): string {
  if (!isValidId(id)) throw new Error('Invalid project id');
  return path.join(PROJECTS_DIR, id);
}

function projectFile(id: string): string {
  return path.join(projectDir(id), 'project.json');
}

export function projectMediaDir(id: string, ...parts: string[]): string {
  const dir = path.join(projectDir(id), ...parts);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function atomicWrite(file: string, data: string | Buffer): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function readWithBackup<T>(file: string): { data: T; recovered: boolean } | null {
  if (!fs.existsSync(file)) return null;
  try {
    return { data: JSON.parse(fs.readFileSync(file, 'utf8')) as T, recovered: false };
  } catch {
    const backup = `${file}.bak`;
    if (fs.existsSync(backup)) {
      try {
        return { data: JSON.parse(fs.readFileSync(backup, 'utf8')) as T, recovered: true };
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function loadProject(id: string): { project: Project; recovered: boolean } | null {
  if (!isValidId(id)) return null;
  const result = readWithBackup<Project>(projectFile(id));
  if (!result) return null;
  const project = result.data;
  if (!project || typeof project !== 'object' || !Array.isArray(project.scenes)) return null;
  if (result.recovered) {
    // Restore the good backup over the corrupt file so the app can keep saving.
    try {
      atomicWrite(projectFile(id), JSON.stringify({ ...project, updatedAt: new Date().toISOString() }, null, 2));
    } catch {
      // ignore
    }
  }
  return { project, recovered: result.recovered };
}

export function saveProject(project: Project): void {
  ensureDirs();
  const id = project.id;
  if (!isValidId(id)) throw new Error('Invalid project id');
  const dir = projectDir(id);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'project.json');
  const next: Project = { ...project, updatedAt: new Date().toISOString() };

  // Keep the previous valid version for automatic recovery.
  if (fs.existsSync(file)) {
    try {
      const prevRaw = fs.readFileSync(file, 'utf8');
      const prev = JSON.parse(prevRaw) as Project;
      if (prev && Array.isArray(prev.scenes)) {
        atomicWrite(`${file}.bak`, prevRaw);
      }
    } catch {
      // Previous file was corrupt; do not overwrite a good backup with it.
    }
  }
  atomicWrite(file, JSON.stringify(next, null, 2));
}

export function deleteProject(id: string): boolean {
  if (!isValidId(id)) return false;
  const dir = projectDir(id);
  if (!fs.existsSync(dir)) return false;
  fs.rmSync(dir, { recursive: true, force: true });
  return true;
}

export function summarizeProject(project: Project): ProjectSummary {
  const status: ProjectSummary['status'] =
    project.render.status === 'queued' ||
    project.render.status === 'bundling' ||
    project.render.status === 'preparing-audio' ||
    project.render.status === 'rendering' ||
    project.render.status === 'encoding'
      ? 'rendering'
      : project.render.status === 'error'
        ? 'error'
        : project.render.status === 'done'
          ? 'rendered'
          : 'draft';
  return {
    id: project.id,
    name: project.name,
    topic: project.topic,
    format: project.format,
    durationSec: project.durationSec,
    updatedAt: project.updatedAt,
    createdAt: project.createdAt,
    status,
    thumbnailUrl: project.thumbnail?.imageUrl,
    videoUrl: project.render.status === 'done' ? project.render.outputUrl : undefined,
    isDemo: project.isDemo,
    sceneCount: project.scenes.length,
    audioReady: project.audio.narration.length > 0 && project.audio.narration.length === project.scenes.length,
    renderStatus: project.render.status,
    renderProgress: project.render.progress,
  };
}

export function listProjects(): ProjectSummary[] {
  ensureDirs();
  const out: ProjectSummary[] = [];
  for (const entry of fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || !isValidId(entry.name)) continue;
    const loaded = loadProject(entry.name);
    if (loaded) out.push(summarizeProject(loaded.project));
  }
  out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return out;
}

export function duplicateProject(source: Project, newId: string, nameSuffix = ' (copy)'): Project {
  const now = new Date().toISOString();
  return {
    ...structuredClone(source),
    id: newId,
    name: `${source.name}${nameSuffix}`,
    isDemo: false,
    batchId: undefined,
    createdAt: now,
    updatedAt: now,
    render: { status: 'idle', progress: 0, logs: [] },
    audio: {
      ...structuredClone(source.audio),
      // Media URLs are project-scoped, so a copy must regenerate audio.
      narration: [],
      subtitles: [],
      sfx: [],
      generatedAt: undefined,
      subtitleMethod: undefined,
    },
    thumbnail: undefined,
    scenes: source.scenes.map((s) => ({ ...structuredClone(s), sfx: s.sfx })),
  };
}

/* ------------------------------ Character library ------------------------------ */

function readCustomCharacters(): CharacterDesign[] {
  if (!fs.existsSync(CHARACTERS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(CHARACTERS_FILE, 'utf8')) as CharacterDesign[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadCharacterLibrary(): CharacterDesign[] {
  ensureDirs();
  const custom = readCustomCharacters();
  const customIds = new Set(custom.map((c) => c.id));
  return [...SEED_CHARACTERS.filter((c) => !customIds.has(c.id)), ...custom];
}

export function saveLibraryCharacter(input: Partial<CharacterDesign> & { name: string }): CharacterDesign {
  ensureDirs();
  const existing = readCustomCharacters();
  const prevSeed = SEED_CHARACTERS.find((c) => c.id === input.id);
  const base = prevSeed ? { ...prevSeed } : undefined;
  const design = characterWithDefaults({
    ...(base ?? {}),
    ...input,
    id: input.id && isValidId(input.id) ? input.id : `char_custom_${Date.now().toString(36)}`,
    custom: true,
  });
  if (base && !input.id) design.id = `char_custom_${Date.now().toString(36)}`;
  const idx = existing.findIndex((c) => c.id === design.id);
  if (idx >= 0) existing[idx] = design;
  else existing.push(design);
  atomicWrite(CHARACTERS_FILE, JSON.stringify(existing, null, 2));
  return design;
}

export function deleteLibraryCharacter(id: string): boolean {
  if (!isValidId(id)) return false;
  const existing = readCustomCharacters();
  const next = existing.filter((c) => c.id !== id);
  if (next.length === existing.length) return false;
  atomicWrite(CHARACTERS_FILE, JSON.stringify(next, null, 2));
  return true;
}

/* ---------------------------------- Thumbnails --------------------------------- */

export function saveThumbnailFile(projectId: string, dataUrl: string): { file: string; url: string } {
  const match = /^data:image\/png;base64,([a-zA-Z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new Error('Thumbnail must be a PNG data URL');
  const buffer = Buffer.from(match[1], 'base64');
  if (buffer.length > 15 * 1024 * 1024) throw new Error('Thumbnail is too large (max 15 MB)');
  const dir = projectMediaDir(projectId, 'thumbnails');
  const file = path.join(dir, 'thumbnail.png');
  atomicWrite(file, buffer);
  return { file, url: `/media/projects/${projectId}/thumbnails/thumbnail.png?v=${Date.now()}` };
}

export function thumbnailStateFromInput(input: Partial<ThumbnailState>, url: string, width: number, height: number): ThumbnailState {
  return {
    imageUrl: url,
    savedAt: new Date().toISOString(),
    title: String(input.title || 'Untitled').slice(0, 160),
    kicker: String(input.kicker || 'CHRONOMYST').slice(0, 160),
    layout: input.layout === 'map' || input.layout === 'portrait' ? input.layout : 'cinematic',
    accent: /^#[0-9a-fA-F]{6}$/.test(String(input.accent)) ? String(input.accent) : '#d6a64a',
    sceneId: input.sceneId,
    width,
    height,
  };
}

/* ------------------------------------ Batch ------------------------------------ */

function batchFile(id: string): string {
  if (!isValidId(id)) throw new Error('Invalid batch id');
  return path.join(BATCH_DIR, `${id}.json`);
}

export function saveBatchJob(job: BatchJob): void {
  ensureDirs();
  atomicWrite(batchFile(job.id), JSON.stringify(job, null, 2));
}

export function loadBatchJob(id: string): BatchJob | null {
  if (!isValidId(id)) return null;
  const res = readWithBackup<BatchJob>(batchFile(id));
  return res?.data ?? null;
}

export function listBatchJobs(): BatchJob[] {
  ensureDirs();
  const jobs: BatchJob[] = [];
  for (const name of fs.readdirSync(BATCH_DIR)) {
    if (!name.endsWith('.json')) continue;
    const id = name.replace(/\.json$/, '');
    const job = loadBatchJob(id);
    if (job) jobs.push(job);
  }
  jobs.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return jobs;
}

export function tmpFile(name: string): string {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  return path.join(TMP_DIR, name);
}

import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import type {
  BatchRequest,
  CharacterDesign,
  CreateProjectRequest,
  CueWord,
  MapConfig,
  Project,
  RenderRequest,
  ResearchResult,
  Scene,
  ScriptResult,
  SourceReference,
  StudioSettings,
  ThumbnailState,
  TimelineItem,
} from '../shared/types';
import {
  CAMERA_MOVES,
  ENVIRONMENTS,
  EXPRESSIONS,
  FORMATS,
  HAIR_STYLES,
  CHARACTER_ACCESSORIES,
  CHARACTER_OUTFITS,
  MAP_REGIONS,
  SCENE_TEMPLATES,
  TIME_OF_DAY,
  emptyAudio,
} from '../shared/types';
import { KNOWLEDGE_ENTRIES, matchKnowledge } from '../shared/knowledge';
import { clamp, clampDuration, slugify, totalDuration, uid, wordCount } from '../shared/utils';
import { characterWithDefaults } from '../shared/characters';
import {
  DATA_DIR,
  DIST_DIR,
  IS_PROD,
  ensureDirs,
  loadSettings,
  sanitizeSettings,
  saveSettings,
} from './config';
import { gatherHealth, clearHealthCache } from './health';
import { realignProjectSubtitles } from './audio';
import { createBatch, getBatch } from './batch';
import {
  createProject,
  isRenderActive,
  refreshResearch,
  regenerateScript,
  startRenderJob,
  ensureProjectAudio,
} from './pipeline';
import {
  deleteLibraryCharacter,
  deleteProject,
  duplicateProject,
  isValidId,
  listBatchJobs,
  listProjects,
  loadCharacterLibrary,
  loadProject,
  saveLibraryCharacter,
  saveProject,
  saveThumbnailFile,
  summarizeProject,
  thumbnailStateFromInput,
} from './store';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type Handler = (req: Request, res: Response) => Promise<unknown> | unknown;
function wrap(fn: Handler) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res)).catch(next);
  };
}

function str(v: unknown, max = 500, fallback = ''): string {
  return typeof v === 'string' ? v.slice(0, max) : fallback;
}

function hexColor(v: unknown, fallback: string): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
}

const CAMERA_SET = new Set<string>(CAMERA_MOVES);
const ENV_SET = new Set<string>(ENVIRONMENTS);
const TOD_SET = new Set<string>(TIME_OF_DAY);
const EXPR_SET = new Set<string>(EXPRESSIONS);
const TEMPLATE_SET = new Set<string>(SCENE_TEMPLATES);
const OUTFIT_SET = new Set<string>(CHARACTER_OUTFITS);
const ACCESSORY_SET = new Set<string>(CHARACTER_ACCESSORIES);
const HAIR_SET = new Set<string>(HAIR_STYLES);

function sanitizeMap(raw: unknown): MapConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const region = typeof r.region === 'string' && (MAP_REGIONS as readonly string[]).includes(r.region) ? (r.region as MapConfig['region']) : 'world';
  const markers: MapConfig['markers'] = [];
  if (Array.isArray(r.markers)) {
    for (const m of r.markers.slice(0, 20)) {
      if (!m || typeof m !== 'object') continue;
      const mm = m as Record<string, unknown>;
      const lat = Number(mm.lat);
      const lng = Number(mm.lng);
      const label = str(mm.label, 48);
      if (!label || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      markers.push({
        id: str(mm.id, 40) || uid('mk'),
        label,
        lat: clamp(lat, -85, 85),
        lng: clamp(lng, -180, 180),
        note: str(mm.note, 180) || undefined,
        kind: ['city', 'event', 'clue', 'origin', 'destination'].includes(String(mm.kind)) ? (mm.kind as NonNullable<MapConfig['markers'][number]['kind']>) : 'city',
      });
    }
  }
  const routes: MapConfig['routes'] = [];
  if (Array.isArray(r.routes)) {
    for (const rt of r.routes.slice(0, 6)) {
      if (!rt || typeof rt !== 'object') continue;
      const rr = rt as Record<string, unknown>;
      const points: [number, number][] = [];
      if (Array.isArray(rr.points)) {
        for (const p of rr.points.slice(0, 80)) {
          if (Array.isArray(p) && p.length >= 2) {
            const lat = Number(p[0]);
            const lng = Number(p[1]);
            if (Number.isFinite(lat) && Number.isFinite(lng)) points.push([clamp(lat, -85, 85), clamp(lng, -180, 180)]);
          }
        }
      }
      if (points.length >= 2) routes.push({ label: str(rr.label, 60, 'Route') || 'Route', points });
    }
  }
  return { region, markers, routes, title: str(r.title, 140) || undefined, showGraticule: r.showGraticule !== false };
}

export function sanitizeScenes(raw: unknown, fallback: Scene[]): Scene[] {
  if (!Array.isArray(raw)) return fallback;
  const out: Scene[] = [];
  const seenIds = new Set<string>();
  for (const item of raw.slice(0, 60)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const rawVis = (r.visual && typeof r.visual === 'object' ? r.visual : {}) as Record<string, unknown>;
    const template = (typeof r.template === 'string' && TEMPLATE_SET.has(r.template) ? r.template : 'narrative') as Scene['template'];
    let id = isValidId(str(r.id, 80)) ? str(r.id, 80) : uid('sc');
    if (seenIds.has(id)) id = uid('sc');
    seenIds.add(id);
    const timelineItems: TimelineItem[] | undefined = Array.isArray(r.timelineItems)
      ? r.timelineItems
          .slice(0, 8)
          .map((t) => ({ year: str((t as Record<string, unknown>)?.year, 30), label: str((t as Record<string, unknown>)?.label, 90) }))
          .filter((t) => t.year || t.label)
      : undefined;
    const charIds = Array.isArray(rawVis.characterIds) ? rawVis.characterIds.map((c) => String(c)).filter((c) => isValidId(c)).slice(0, 4) : [];
    const visual: Scene['visual'] = {
      environment: (typeof rawVis.environment === 'string' && ENV_SET.has(rawVis.environment) ? rawVis.environment : 'study') as Scene['visual']['environment'],
      timeOfDay: (typeof rawVis.timeOfDay === 'string' && TOD_SET.has(rawVis.timeOfDay) ? rawVis.timeOfDay : 'dusk') as Scene['visual']['timeOfDay'],
      camera: (typeof rawVis.camera === 'string' && CAMERA_SET.has(rawVis.camera) ? rawVis.camera : 'push-in') as Scene['visual']['camera'],
      particles: (['dust', 'embers', 'mist', 'stars', 'sand', 'none'].includes(String(rawVis.particles)) ? rawVis.particles : 'dust') as Scene['visual']['particles'],
      fog: clamp(Number(rawVis.fog ?? 0.25) || 0, 0, 0.9),
      weather: ['clear', 'storm', 'wind', 'rain'].includes(String(rawVis.weather)) ? (rawVis.weather as 'clear' | 'storm' | 'wind' | 'rain') : undefined,
      characterIds: charIds,
      characterPose: ['stand', 'walk', 'point', 'read', 'torch', 'think'].includes(String(rawVis.characterPose)) ? (rawVis.characterPose as NonNullable<Scene['visual']['characterPose']>) : undefined,
      expression: (typeof rawVis.expression === 'string' && EXPR_SET.has(rawVis.expression) ? rawVis.expression : 'neutral') as Scene['visual']['expression'],
      characterX: clamp(Number(rawVis.characterX ?? 0.7) || 0.7, 0.1, 0.9),
      map: template === 'map' ? sanitizeMap(rawVis.map) ?? { region: 'world', markers: [], routes: [], title: 'Locate the case', showGraticule: true } : sanitizeMap(rawVis.map),
      accent: hexColor(rawVis.accent, '#d6a64a'),
      symbol: ['scroll', 'amphora', 'tablet', 'compass', 'skull', 'letter', 'crown', 'astrolabe', 'sundial'].includes(String(rawVis.symbol))
        ? (rawVis.symbol as NonNullable<Scene['visual']['symbol']>)
        : undefined,
      sourceLabel: str(rawVis.sourceLabel, 160) || undefined,
      preferredSide: ['left', 'right', 'center'].includes(String(rawVis.preferredSide)) ? (rawVis.preferredSide as 'left' | 'right' | 'center') : 'left',
    };
    out.push({
      id,
      template,
      chapter: str(r.chapter, 50) || undefined,
      title: str(r.title, 120, 'Untitled scene') || 'Untitled scene',
      kicker: str(r.kicker, 120),
      narration: str(r.narration, 8000),
      onScreenText: str(r.onScreenText, 320) || undefined,
      attribution: str(r.attribution, 120) || undefined,
      timelineItems,
      durationSec: clamp(Number(r.durationSec) || 5, 0.5, 3600),
      transition: ['fade', 'dip-to-black', 'wipe'].includes(String(r.transition)) ? (r.transition as Scene['transition']) : 'fade',
      sfx: ['whoosh', 'boom', 'shimmer', 'page', 'pulse', 'chime', 'storm'].includes(String(r.sfx)) ? (r.sfx as Scene['sfx']) : undefined,
      visual,
    });
  }
  return out;
}

function sanitizeCharacters(raw: unknown, fallback: CharacterDesign[]): CharacterDesign[] {
  if (!Array.isArray(raw)) return fallback;
  const out: CharacterDesign[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 80)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const name = str(r.name, 70).trim();
    if (!name) continue;
    let id = isValidId(str(r.id, 80)) ? str(r.id, 80) : `char_custom_${uid('c').slice(2)}`;
    if (seen.has(id)) id = `char_custom_${uid('c').slice(2)}`;
    seen.add(id);
    const design = characterWithDefaults({
      id,
      name,
      role: str(r.role, 90, 'Historical figure'),
      era: str(r.era, 90, 'Historical era'),
      bio: str(r.bio, 600) || undefined,
      skinTone: hexColor(r.skinTone, '#d3a17c'),
      hairColor: hexColor(r.hairColor, '#3a2a22'),
      hairStyle: (typeof r.hairStyle === 'string' && HAIR_SET.has(r.hairStyle) ? r.hairStyle : 'short') as CharacterDesign['hairStyle'],
      outfit: (typeof r.outfit === 'string' && OUTFIT_SET.has(r.outfit) ? r.outfit : 'robe') as CharacterDesign['outfit'],
      outfitColor: hexColor(r.outfitColor, '#243b5a'),
      trimColor: hexColor(r.trimColor, '#c9a250'),
      accessory: (typeof r.accessory === 'string' && ACCESSORY_SET.has(r.accessory) ? r.accessory : 'none') as CharacterDesign['accessory'],
      beard: r.beard === true,
      seed: Number.isFinite(Number(r.seed)) ? Math.round(Number(r.seed)) : 42,
      custom: r.custom === true,
      projectId: str(r.projectId, 80) || undefined,
    });
    out.push(design);
  }
  return out.length ? out : fallback;
}

function sanitizeScript(raw: unknown, prev: ScriptResult | undefined, fallbackScenes: Scene[]): ScriptResult | undefined {
  if (!raw || typeof raw !== 'object') return prev;
  const r = raw as Record<string, unknown>;
  const scenes = sanitizeScenes(r.scenes, fallbackScenes);
  return {
    title: str(r.title, 120, prev?.title ?? 'Untitled'),
    subtitle: str(r.subtitle, 180, prev?.subtitle ?? ''),
    logline: str(r.logline, 400, prev?.logline ?? ''),
    scenes,
    engine: prev?.engine ?? (r.engine === 'ollama' ? 'ollama' : 'builtin'),
    model: prev?.model,
    generatedAt: prev?.generatedAt ?? new Date().toISOString(),
    targetDurationSec: clampDuration(Number(r.targetDurationSec ?? prev?.targetDurationSec ?? 60)),
    wordCount: scenes.reduce((n, s) => n + wordCount(s.narration), 0),
  };
}

function sanitizeProjectForSave(prev: Project, body: Record<string, unknown>): Project {
  const next: Project = structuredClone(prev);
  let scenesChanged = false;
  if (typeof body.name === 'string' && body.name.trim()) next.name = body.name.trim().slice(0, 140);
  if (typeof body.topic === 'string' && body.topic.trim()) next.topic = body.topic.trim().slice(0, 180);
  if (typeof body.tagline === 'string') next.tagline = body.tagline.slice(0, 180);
  if (typeof body.era === 'string') next.era = body.era.slice(0, 140);
  if (body.targetDurationSec !== undefined) next.targetDurationSec = clampDuration(Number(body.targetDurationSec));
  if (Array.isArray(body.warnings)) next.warnings = body.warnings.map((w) => String(w).slice(0, 500)).slice(0, 20);
  if (body.brand && typeof body.brand === 'object') {
    const b = body.brand as Record<string, unknown>;
    next.brand = {
      showWatermark: b.showWatermark !== false,
      ratingLabel: str(b.ratingLabel, 60, next.brand.ratingLabel ?? 'HISTORICAL DOCUMENTARY'),
    };
  }
  if (body.format === '16:9' || body.format === '9:16') {
    if (next.format !== body.format) scenesChanged = true;
    next.format = body.format;
    next.width = FORMATS[body.format].width;
    next.height = FORMATS[body.format].height;
  }
  if (body.characters !== undefined) next.characters = sanitizeCharacters(body.characters, prev.characters);
  if (body.script !== undefined) next.script = sanitizeScript(body.script, prev.script, prev.scenes);
  if (body.scenes !== undefined) {
    const scenes = sanitizeScenes(body.scenes, prev.scenes);
    if (JSON.stringify(scenes) !== JSON.stringify(prev.scenes)) scenesChanged = true;
    next.scenes = scenes;
    next.durationSec = totalDuration(scenes);
  }
  // Research, audio, render, thumbnail and identity are only changed through their dedicated endpoints.
  next.research = prev.research;
  next.audio = prev.audio;
  next.thumbnail = prev.thumbnail;
  next.isDemo = prev.isDemo;
  next.batchId = prev.batchId;
  next.createdAt = prev.createdAt;
  next.id = prev.id;
  if (scenesChanged && !isRenderActive(prev.id)) {
    next.render = { status: 'idle', progress: 0, logs: [] };
  } else {
    next.render = prev.render;
  }
  return next;
}

export function createApp(): express.Express {
  ensureDirs();
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '25mb' }));

  // Media files: audio, video and thumbnails. CORS lets the Remotion renderer fetch them.
  app.use(
    '/media',
    cors(),
    express.static(DATA_DIR, {
      fallthrough: true,
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.mp4')) res.setHeader('Content-Type', 'video/mp4');
        if (filePath.endsWith('.wav')) res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );

  app.get('/api/health', wrap(async (req: Request, res: Response) => {
    const force = req.query.force === '1';
    const info = await gatherHealth(force);
    res.json(info);
  }));

  app.get('/api/settings', wrap((_req, res) => {
    res.json(loadSettings());
  }));

  app.put('/api/settings', wrap((req, res) => {
    const current = loadSettings();
    const next = sanitizeSettings((req.body ?? {}) as Partial<StudioSettings>, current);
    const saved = saveSettings(next);
    clearHealthCache();
    res.json(saved);
  }));

  app.get('/api/knowledge', wrap((_req, res) => {
    res.json({
      topics: KNOWLEDGE_ENTRIES.map((e) => ({ id: e.id, title: e.title, era: e.era, subtitle: e.subtitle, minutes: Math.round(e.beats.reduce((n: number, b: { narration: string }) => n + wordCount(b.narration), 0) / 2.35) })),
    });
  }));

  app.get('/api/projects', wrap((_req, res) => {
    res.json({ projects: listProjects() });
  }));

  app.post('/api/projects', wrap(async (req, res) => {
    const body = (req.body ?? {}) as Partial<CreateProjectRequest>;
    const settings = loadSettings();
    const { project, warnings } = await createProject(
      {
        topic: String(body.topic ?? '').trim(),
        format: body.format === '9:16' ? '9:16' : '16:9',
        durationSec: clampDuration(Number(body.durationSec ?? 60)),
        engine: body.engine === 'ollama' || body.engine === 'builtin' ? body.engine : 'auto',
        model: typeof body.model === 'string' ? body.model : undefined,
        isDemoTemplate: body.isDemoTemplate === true,
      },
      settings,
    );
    res.status(201).json({ project, warnings });
  }));

  app.get('/api/projects/:id', wrap((req, res) => {
    const loaded = loadProject(String(req.params.id));
    if (!loaded) throw new HttpError(404, 'Project not found');
    res.json({ project: loaded.project, recovered: loaded.recovered });
  }));

  app.put('/api/projects/:id', wrap((req, res) => {
    const id = String(req.params.id);
    const loaded = loadProject(id);
    if (!loaded) throw new HttpError(404, 'Project not found');
    const next = sanitizeProjectForSave(loaded.project, (req.body ?? {}) as Record<string, unknown>);
    saveProject(next);
    res.json({ project: next });
  }));

  app.delete('/api/projects/:id', wrap((req, res) => {
    const id = String(req.params.id);
    if (isRenderActive(id)) throw new HttpError(409, 'This project is rendering. Wait for the render to finish before deleting it.');
    const loaded = loadProject(id);
    if (!loaded) throw new HttpError(404, 'Project not found');
    deleteProject(id);
    res.json({ ok: true });
  }));

  app.post('/api/projects/:id/duplicate', wrap((req, res) => {
    const id = String(req.params.id);
    const loaded = loadProject(id);
    if (!loaded) throw new HttpError(404, 'Project not found');
    const newId = `proj_${slugify(loaded.project.name).slice(0, 30)}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const copy = duplicateProject(loaded.project, newId);
    // Keep the character designs and scenes; audio/subtitles are regenerated for the new project.
    copy.audio = { ...emptyAudio(loaded.project.audio.voice), speed: loaded.project.audio.speed };
    saveProject(copy);
    res.status(201).json({ project: copy });
  }));

  app.post('/api/projects/:id/script/regenerate', wrap(async (req, res) => {
    const id = String(req.params.id);
    const body = (req.body ?? {}) as { engine?: 'auto' | 'ollama' | 'builtin'; model?: string; durationSec?: number };
    if (isRenderActive(id)) throw new HttpError(409, 'This project is rendering. Wait for the render to finish.');
    const { project, warnings } = await regenerateScript(
      id,
      {
        engine: body.engine === 'ollama' || body.engine === 'builtin' ? body.engine : 'auto',
        model: typeof body.model === 'string' ? body.model : undefined,
        durationSec: body.durationSec !== undefined ? clampDuration(Number(body.durationSec)) : undefined,
      },
      loadSettings(),
    );
    res.json({ project, warnings });
  }));

  app.post('/api/projects/:id/research', wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!loadProject(id)) throw new HttpError(404, 'Project not found');
    const body = (req.body ?? {}) as { useOllama?: boolean };
    const project = await refreshResearch(id, loadSettings(), body.useOllama !== false);
    res.json({ project });
  }));

  app.post('/api/projects/:id/audio', wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!loadProject(id)) throw new HttpError(404, 'Project not found');
    if (isRenderActive(id)) throw new HttpError(409, 'This project is rendering. Wait for the render to finish.');
    const body = (req.body ?? {}) as { voice?: string; speed?: number; useWhisper?: boolean };
    const voice = typeof body.voice === 'string' && /^[a-z0-9_+]+$/i.test(body.voice) ? body.voice : undefined;
    const speed = body.speed !== undefined ? clamp(Number(body.speed) || 0.9, 0.6, 1.4) : undefined;
    const result = await ensureProjectAudio(
      id,
      { voice, speed, useWhisper: body.useWhisper !== false, force: true },
      loadSettings(),
    );
    res.json({ project: result.project, warnings: result.warnings });
  }));

  app.post('/api/projects/:id/subtitles/align', wrap(async (req, res) => {
    const id = String(req.params.id);
    const loaded = loadProject(id);
    if (!loaded) throw new HttpError(404, 'Project not found');
    if (isRenderActive(id)) throw new HttpError(409, 'This project is rendering. Wait for the render to finish.');
    const { project } = await realignProjectSubtitles(loaded.project, loadSettings());
    saveProject(project);
    res.json({ project });
  }));

  app.post('/api/projects/:id/render', wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!loadProject(id)) throw new HttpError(404, 'Project not found');
    if (isRenderActive(id)) {
      const p = loadProject(id)!.project;
      res.status(202).json({ project: p, alreadyRunning: true });
      return;
    }
    const body = (req.body ?? {}) as RenderRequest;
    if (body.gl !== undefined && !['auto', 'angle', 'swangle', 'vulkan', 'swiftshader'].includes(String(body.gl))) {
      throw new HttpError(400, 'Invalid GL renderer');
    }
    const project = await startRenderJob(
      id,
      { gl: body.gl, concurrency: body.concurrency, force: body.force === true },
      loadSettings(),
    );
    res.status(202).json({ project });
  }));

  app.post('/api/projects/:id/thumbnail', wrap((req, res) => {
    const id = String(req.params.id);
    const loaded = loadProject(id);
    if (!loaded) throw new HttpError(404, 'Project not found');
    const body = (req.body ?? {}) as { imageDataUrl?: string; meta?: Partial<ThumbnailState> };
    if (typeof body.imageDataUrl !== 'string') throw new HttpError(400, 'imageDataUrl is required');
    const { url } = saveThumbnailFile(id, body.imageDataUrl);
    const thumb = thumbnailStateFromInput(body.meta ?? {}, url, loaded.project.width, loaded.project.height);
    const next: Project = { ...loaded.project, thumbnail: thumb };
    saveProject(next);
    res.json({ project: next });
  }));

  app.get('/api/library/characters', wrap((_req, res) => {
    res.json({ characters: loadCharacterLibrary() });
  }));

  app.post('/api/library/characters', wrap((req, res) => {
    const body = (req.body ?? {}) as Partial<CharacterDesign>;
    if (typeof body.name !== 'string' || !body.name.trim()) throw new HttpError(400, 'Character name is required');
    const saved = saveLibraryCharacter({
      ...body,
      name: body.name.trim().slice(0, 70),
      id: typeof body.id === 'string' && isValidId(body.id) ? body.id : undefined,
    });
    res.status(201).json({ character: saved, characters: loadCharacterLibrary() });
  }));

  app.delete('/api/library/characters/:id', wrap((req, res) => {
    const id = String(req.params.id);
    if (!isValidId(id)) throw new HttpError(400, 'Invalid character id');
    const ok = deleteLibraryCharacter(id);
    if (!ok) throw new HttpError(404, 'Built-in characters cannot be deleted. Only custom library characters can be removed.');
    res.json({ ok: true, characters: loadCharacterLibrary() });
  }));

  app.get('/api/batch', wrap((_req, res) => {
    res.json({ jobs: listBatchJobs() });
  }));

  app.post('/api/batch', wrap((req, res) => {
    const body = (req.body ?? {}) as BatchRequest;
    const job = createBatch(body, loadSettings());
    res.status(202).json({ job });
  }));

  app.get('/api/batch/:id', wrap((req, res) => {
    const job = getBatch(String(req.params.id));
    if (!job) throw new HttpError(404, 'Batch job not found');
    res.json({ job });
  }));

  // Serve the built single-page app in production.
  if (IS_PROD && fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    app.use(express.static(DIST_DIR, { index: false }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/media')) return next();
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Error handler.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    if (status >= 500) console.error('[chronomyst]', err);
    if (!res.headersSent) res.status(status).json({ error: message });
  });

  return app;
}

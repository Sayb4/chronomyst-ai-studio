import type {
  CameraMove,
  CharacterAccessory,
  CharacterDesign,
  CharacterOutfit,
  EnvironmentId,
  FormatId,
  HairStyle,
  MapConfig,
  MapMarker,
  MapRegionId,
  ParticleKind,
  Scene,
  SceneTemplate,
  SceneVisual,
  ScriptResult,
  StudioSettings,
  SymbolKind,
  TimeOfDay,
  TimelineItem,
  Verdict,
} from '../shared/types';
import {
  CAMERA_MOVES,
  CHARACTER_ACCESSORIES,
  CHARACTER_OUTFITS,
  ENVIRONMENTS,
  EXPRESSIONS,
  HAIR_STYLES,
  MAP_REGIONS,
  SCENE_TEMPLATES,
  TIME_OF_DAY,
} from '../shared/types';
import { SEED_CHARACTERS, characterWithDefaults } from '../shared/characters';
import {
  matchKnowledge,
  unknownTopicEntry,
  writeBuiltinScript,
  type KnowledgeEntry,
} from '../shared/knowledge';
import { clamp, clampDuration, round2, uid, wordCount } from '../shared/utils';

export interface ScriptOptions {
  topic: string;
  format: FormatId;
  durationSec: number;
  engine: 'auto' | 'ollama' | 'builtin';
  model?: string;
  preferAllBeats?: boolean;
}

export interface GeneratedScript {
  script: ScriptResult;
  entry?: KnowledgeEntry;
  characters: CharacterDesign[];
  warnings: string[];
}

export interface OllamaProbe {
  available: boolean;
  models: string[];
  error?: string;
}

const OLLAMA_BASE_TIMEOUT = 1600;

export async function probeOllama(settings: StudioSettings, timeoutMs = OLLAMA_BASE_TIMEOUT): Promise<OllamaProbe> {
  try {
    const res = await fetch(`${settings.ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return { available: false, models: [], error: `Ollama HTTP ${res.status}` };
    const data = (await res.json()) as { models?: { name?: string; model?: string }[] };
    const models = (data.models ?? []).map((m) => m.name || m.model || '').filter(Boolean);
    return { available: true, models };
  } catch (err) {
    return { available: false, models: [], error: err instanceof Error ? err.message : 'Ollama unreachable' };
  }
}

export async function chooseOllamaModel(settings: StudioSettings, explicitModel?: string): Promise<{ model?: string; probe: OllamaProbe }> {
  const probe = await probeOllama(settings);
  if (!probe.available) return { probe };
  const wanted = (explicitModel || settings.ollamaModel || '').trim();
  if (wanted) {
    const exact = probe.models.find((m) => m === wanted || m === `${wanted}:latest`);
    return { model: exact || wanted, probe };
  }
  return { model: probe.models[0], probe };
}

export async function ollamaChat(
  settings: StudioSettings,
  model: string,
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  opts: { formatJson?: boolean; timeoutMs?: number; temperature?: number } = {},
): Promise<string> {
  const res = await fetch(`${settings.ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      ...(opts.formatJson === false ? {} : { format: 'json' }),
      options: { temperature: opts.temperature ?? 0.6, num_ctx: 8192 },
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 300_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Ollama returned HTTP ${res.status}${text ? `: ${text.slice(0, 240)}` : ''}`);
  }
  const data = (await res.json()) as { message?: { content?: string }; response?: string; error?: string };
  const content = data.message?.content ?? data.response ?? '';
  if (!content) throw new Error(data.error || 'Ollama returned an empty response');
  return content;
}

export function extractJson(text: string): unknown {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(cleaned);
  } catch {
    const repaired = cleaned.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(repaired);
  }
}

/** Fit scene durations to a runtime, weighted by narration length. */
export function fitSceneDurations(scenes: Scene[], durationSec: number): void {
  if (!scenes.length) return;
  const weights = scenes.map((s) => {
    const base = wordCount(s.narration) + 2.2;
    if (s.template === 'title') return base + 2.6;
    if (s.template === 'finale') return base + 3.2;
    if (s.template === 'quote') return base + 1.0;
    return base;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let sum = 0;
  scenes.forEach((scene, i) => {
    scene.durationSec = round2(Math.max(2.0, (weights[i] / totalW) * durationSec));
    sum += scene.durationSec;
  });
  const last = scenes[scenes.length - 1];
  last.durationSec = round2(Math.max(2.0, last.durationSec + (durationSec - sum)));
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v.trim() : fallback;
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function asArray<T = unknown>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function normalizeMap(raw: unknown, fallback?: MapConfig): MapConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const region = pickEnum<MapRegionId>(r.region, MAP_REGIONS, fallback?.region ?? 'world');
  const markers: MapMarker[] = [];
  for (const m of asArray<Record<string, unknown>>(r.markers)) {
    const lat = Number(m.lat);
    const lng = Number(m.lng);
    const label = asString(m.label);
    if (!label || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    markers.push({
      id: asString(m.id) || uid('mk'),
      label: label.slice(0, 48),
      lat: clamp(lat, -85, 85),
      lng: clamp(lng, -180, 180),
      note: asString(m.note).slice(0, 160) || undefined,
      kind: pickEnum(m.kind, ['city', 'event', 'clue', 'origin', 'destination'] as const, 'city'),
    });
  }
  const routes: MapConfig['routes'] = [];
  for (const route of asArray<Record<string, unknown>>(r.routes)) {
    const points: [number, number][] = [];
    for (const pt of asArray<unknown>(route.points)) {
      if (Array.isArray(pt) && pt.length >= 2) {
        const lat = Number(pt[0]);
        const lng = Number(pt[1]);
        if (Number.isFinite(lat) && Number.isFinite(lng)) points.push([clamp(lat, -85, 85), clamp(lng, -180, 180)]);
      }
    }
    if (points.length >= 2) routes.push({ label: asString(route.label, 'Route').slice(0, 60), points });
  }
  return {
    region,
    title: asString(r.title).slice(0, 140) || fallback?.title,
    showGraticule: r.showGraticule !== false,
    markers: markers.length ? markers : fallback?.markers ?? [],
    routes: routes.length ? routes : fallback?.routes ?? [],
  };
}

const OUTFITS = CHARACTER_OUTFITS;
const ACCESSORIES = CHARACTER_ACCESSORIES;
const HAIRS = HAIR_STYLES;

function normalizeNewCharacters(raw: unknown, existing: CharacterDesign[]): CharacterDesign[] {
  const out: CharacterDesign[] = [];
  for (const item of asArray<Record<string, unknown>>(raw)) {
    const name = asString(item.name).slice(0, 60);
    if (!name) continue;
    const outfit = pickEnum<CharacterOutfit>(item.outfit, OUTFITS, 'robe');
    const hairStyle = pickEnum<HairStyle>(item.hairStyle, HAIRS, 'short');
    const accessory = pickEnum<CharacterAccessory>(item.accessory, ACCESSORIES, 'none');
    let id = asString(item.id) || `char_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}`;
    if (existing.some((c) => c.id === id)) id = `${id}_${out.length + 1}`;
    out.push(
      characterWithDefaults({
        id,
        name,
        role: asString(item.role, 'Historical figure').slice(0, 80),
        era: asString(item.era, 'Historical era').slice(0, 80),
        bio: asString(item.bio).slice(0, 500) || undefined,
        skinTone: /^#[0-9a-fA-F]{6}$/.test(asString(item.skinTone)) ? asString(item.skinTone) : '#d3a17c',
        hairColor: /^#[0-9a-fA-F]{6}$/.test(asString(item.hairColor)) ? asString(item.hairColor) : '#3a2a22',
        hairStyle,
        outfit,
        outfitColor: /^#[0-9a-fA-F]{6}$/.test(asString(item.outfitColor)) ? asString(item.outfitColor) : '#243b5a',
        trimColor: /^#[0-9a-fA-F]{6}$/.test(asString(item.trimColor)) ? asString(item.trimColor) : '#c9a250',
        accessory,
        beard: item.beard === true,
        seed: 100 + existing.length + out.length + 7,
        custom: true,
      }),
    );
  }
  return out;
}

function findCharacterByName(characters: CharacterDesign[], name: string): CharacterDesign | undefined {
  const n = name.toLowerCase().trim();
  if (!n) return undefined;
  return characters.find(
    (c) =>
      c.id.toLowerCase() === n ||
      c.name.toLowerCase() === n ||
      c.name.toLowerCase().includes(n) ||
      n.includes(c.name.toLowerCase().split(' ')[0] || '###'),
  );
}

function buildScriptPrompt(topic: string, format: FormatId, durationSec: number, sceneCount: number, entry?: KnowledgeEntry): string {
  const targetWords = Math.round(durationSec * 2.35);
  const wordsPerScene = Math.round(targetWords / sceneCount);
  const reference = entry
    ? `\nREFERENCE DOSSIER (curated, accurate — stay consistent with these facts):\nTitle: ${entry.title}\nEra: ${entry.era}\nFacts:\n${entry.facts.map((f) => `- ${f.text}`).join('\n')}\nSources:\n${entry.sources.map((s) => `- [${s.id}] ${s.publisher}: ${s.title} (${s.url})`).join('\n')}`
    : '';
  return `Create a ${durationSec}-second ${format === '9:16' ? 'vertical YouTube Shorts' : 'widescreen YouTube'} documentary script for ChronoMyst about: "${topic}".
Brand: ChronoMyst. Tagline: "History has secrets. We uncover them." Style: cinematic 2D historical mystery documentary. Tone: deep, calm, evidence-first, atmospheric. No sensationalism. No invented quotations. Clearly mark uncertain claims.
Target narration length: about ${targetWords} words total, spread across exactly ${sceneCount} scenes (about ${wordsPerScene} words each, ${Math.round(wordsPerScene / 2.35)} seconds each).
${reference}

Return ONLY one JSON object with this exact shape:
{
  "title": "string (max 70 chars)",
  "subtitle": "string (max 120 chars)",
  "logline": "string (max 240 chars)",
  "newCharacters": [
    { "name": "string", "role": "string", "era": "string", "bio": "string", "skinTone": "#hex", "hairColor": "#hex", "hairStyle": "short|long|bun|bald|curly|braided|wavy", "outfit": "robe|tunic|coat|armor|sailor|suit|vestment|explorer|dress", "outfitColor": "#hex", "trimColor": "#hex", "accessory": "none|laurel|glasses|hat|helmet|hood|crown|veil|monocle", "beard": false }
  ],
  "scenes": [
    {
      "template": "title|narrative|map|character|evidence|quote|timeline|finale",
      "chapter": "PROLOGUE|CHAPTER I|...",
      "title": "scene title (max 48 chars)",
      "kicker": "short uppercase label",
      "narration": "the spoken narration for this scene",
      "onScreenText": "optional short text shown on screen (required for quote/timeline)",
      "attribution": "optional attribution (for quote template)",
      "timelineItems": [{ "year": "optional for timeline", "label": "optional for timeline" }],
      "environment": "library|desert|temple|sea|city|catacomb|study|harbor|forest",
      "timeOfDay": "dawn|day|dusk|night",
      "camera": "push-in|pull-out|pan-left|pan-right|crane-up|orbit|static",
      "particles": "dust|embers|mist|stars|sand|none",
      "fog": 0.25,
      "weather": "clear|storm|wind|rain",
      "symbol": "scroll|amphora|tablet|compass|skull|letter|crown|astrolabe|sundial",
      "characters": ["names from newCharacters or these available names: ${SEED_CHARACTERS.slice(0, 9).map((c) => c.name).join(', ')}"],
      "preferredSide": "left|right|center",
      "sfx": "whoosh|boom|shimmer|page|pulse|chime|storm",
      "transition": "fade|dip-to-black|wipe",
      "map": null
    }
  ]
}

Rules:
- Scene 1 MUST use template "title". The LAST scene MUST use template "finale".
- Use 1-2 "map" templates only when real geographic locations are known. For a map scene, set "map" to:
  { "region": "mediterranean|egypt|north-atlantic|british-isles|europe|near-east|americas|world", "title": "map title", "markers": [{ "label": "place", "lat": 0.0, "lng": 0.0, "note": "short note", "kind": "origin|event|clue|destination|city" }], "routes": [{ "label": "route name", "points": [[lat, lng], [lat, lng]] }] }
  For non-map scenes set "map": null.
- Use "character" for a key historical figure (then list that character in "characters"). Use "evidence" for physical clues or documents. Use "quote" for a key open question (onScreenText is the big line; never invent a quotation from a real person). Use "timeline" for a sequence of dated events with timelineItems.
- Scene narration: documentary voice, no stage directions, no speaker labels, no markdown, no "Welcome to". Do not repeat the same sentence.
- Keep all scenes distinct and paced for a ${durationSec}-second video.`;
}

export function normalizeAiScript(raw: unknown, opts: { topic: string; format: FormatId; durationSec: number; model: string; entry?: KnowledgeEntry }): { script: ScriptResult; characters: CharacterDesign[] } {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const baseCharacters = [...SEED_CHARACTERS];
  const newChars = normalizeNewCharacters(root.newCharacters, baseCharacters);
  const characters = [...baseCharacters, ...newChars];
  const rawScenes = asArray<Record<string, unknown>>(root.scenes).slice(0, 24);
  const entry = opts.entry;

  const scenes: Scene[] = [];
  rawScenes.forEach((r, index) => {
    const narration = asString(r.narration).replace(/\s+/g, ' ');
    if (narration.length < 8) return;
    let template = pickEnum<SceneTemplate>(r.template, SCENE_TEMPLATES, 'narrative');
    if (index === 0) template = 'title';
    const title = asString(r.title, template === 'title' ? opts.topic : `Scene ${index + 1}`).slice(0, 70);
    const kicker = asString(r.kicker, 'CHRONOMYST').toUpperCase().slice(0, 80);
    const env = pickEnum<EnvironmentId>(r.environment, ENVIRONMENTS, entry?.environment ?? 'study');
    const tod = pickEnum<TimeOfDay>(r.timeOfDay, TIME_OF_DAY, 'dusk');
    const camera = pickEnum<CameraMove>(r.camera, CAMERA_MOVES, 'push-in');
    const particles = pickEnum<ParticleKind>(r.particles, ['dust', 'embers', 'mist', 'stars', 'sand', 'none'] as const, 'dust');
    const weather = pickEnum(r.weather, ['clear', 'storm', 'wind', 'rain'] as const, 'clear');
    const symbol = pickEnum<SymbolKind>(r.symbol, ['scroll', 'amphora', 'tablet', 'compass', 'skull', 'letter', 'crown', 'astrolabe', 'sundial'] as const, 'scroll');
    const fog = clamp(Number(r.fog ?? 0.25) || 0.25, 0, 0.9);
    const side = pickEnum(r.preferredSide, ['left', 'right', 'center'] as const, 'left');

    // Resolve characters by name or id.
    const requested = asArray<unknown>(r.characters).map((c) => asString(c)).filter(Boolean);
    let charIds = requested
      .map((name) => findCharacterByName(characters, name)?.id)
      .filter((id): id is string => Boolean(id));
    if (template === 'character' && charIds.length === 0) {
      charIds = newChars.length ? [newChars[0].id] : baseCharacters[baseCharacters.length - 1] ? [baseCharacters[baseCharacters.length - 1].id] : [];
    }
    if (template === 'title' || template === 'finale' || template === 'map') charIds = charIds.slice(0, 1);
    else charIds = [...new Set(charIds)].slice(0, 2);

    let timelineItems: TimelineItem[] | undefined;
    if (template === 'timeline') {
      timelineItems = asArray<Record<string, unknown>>(r.timelineItems)
        .map((it) => ({ year: asString(it.year).slice(0, 24), label: asString(it.label).slice(0, 80) }))
        .filter((it) => it.year && it.label)
        .slice(0, 6);
      if (timelineItems.length < 2) timelineItems = entry?.timelineItems ?? [
        { year: '?', label: 'The record is incomplete' },
        { year: '?', label: 'The question remains open' },
      ];
    }

    const map: MapConfig | undefined =
      template === 'map' ? normalizeMap(r.map, entry?.map ?? { region: 'world', markers: [], routes: [], title: 'Locate the case' }) : undefined;

    const onScreenText = asString(r.onScreenText).slice(0, 180) || undefined;
    if (template === 'quote' && !onScreenText) {
      // A quote card without a supplied line uses a short phrase from the narration, never a fabricated quote.
      const firstSentence = narration.split(/(?<=[.!?])\s+/)[0] || narration;
      (r as Record<string, unknown>).onScreenText = firstSentence.slice(0, 110);
    }
    if (template === 'timeline' && !asString(r.onScreenText)) {
      (r as Record<string, unknown>).onScreenText = 'A chronology of the case';
    }

    const visual: SceneVisual = {
      environment: env,
      timeOfDay: tod,
      camera,
      particles,
      fog,
      weather: weather === 'clear' ? undefined : weather,
      characterIds: charIds,
      characterPose: template === 'character' ? 'think' : charIds.length ? 'stand' : undefined,
      expression: template === 'character' ? 'curious' : 'neutral',
      characterX: side === 'left' ? 0.72 : side === 'right' ? 0.28 : 0.5,
      preferredSide: side,
      map,
      accent: entry?.accent ?? '#d6a64a',
      symbol: template === 'map' ? 'compass' : symbol,
      sourceLabel: template === 'evidence' ? (entry ? entry.sources.slice(0, 2).map((s) => s.publisher).join(' · ') : 'Open sources · verify before publishing') : undefined,
    };
    const sceneSfx = pickEnum(r.sfx, ['whoosh', 'boom', 'shimmer', 'page', 'pulse', 'chime', 'storm'] as const, template === 'title' ? 'boom' : 'page');
    scenes.push({
      id: uid('sc'),
      template,
      chapter: asString(r.chapter).slice(0, 40) || (index === 0 ? 'PROLOGUE' : `CHAPTER ${index}`),
      title,
      kicker,
      narration,
      onScreenText: asString(r.onScreenText).slice(0, 180) || undefined,
      attribution: asString(r.attribution).slice(0, 80) || (template === 'quote' ? 'THE OPEN QUESTION' : undefined),
      timelineItems,
      durationSec: 5,
      transition: pickEnum(r.transition, ['fade', 'dip-to-black', 'wipe'] as const, template === 'finale' ? 'dip-to-black' : 'fade'),
      sfx: sceneSfx,
      visual,
    });
  });

  if (scenes.length < 3) throw new Error('The AI response did not contain enough usable scenes');
  if (scenes[0].template !== 'title') scenes[0].template = 'title';

  // Guarantee a finale last.
  let finale = scenes[scenes.length - 1];
  if (finale.template !== 'finale') {
    finale = {
      ...finale,
      id: uid('sc'),
      template: 'finale',
      chapter: 'EPILOGUE',
      kicker: 'CHRONOMYST',
      title: 'History Has Secrets.',
      narration: `${finale.narration} History has secrets. We uncover them.`.trim(),
      onScreenText: 'We uncover them.',
      transition: 'dip-to-black',
      timelineItems: undefined,
      visual: {
        ...finale.visual,
        environment: finale.visual.environment,
        camera: 'pull-out',
        symbol: finale.visual.symbol,
        map: undefined,
      },
    };
    scenes.push(finale);
  }

  const duration = clampDuration(opts.durationSec);
  fitSceneDurations(scenes, duration);

  const script: ScriptResult = {
    title: asString(root.title, entry?.title ?? opts.topic).slice(0, 90),
    subtitle: asString(root.subtitle, entry?.subtitle ?? 'A ChronoMyst historical investigation').slice(0, 140),
    logline: asString(root.logline, entry?.logline ?? '').slice(0, 320),
    scenes,
    engine: 'ollama',
    model: opts.model,
    generatedAt: new Date().toISOString(),
    targetDurationSec: duration,
    wordCount: scenes.reduce((n, s) => n + wordCount(s.narration), 0),
  };
  return { script, characters };
}

async function generateWithOllama(
  settings: StudioSettings,
  opts: ScriptOptions,
  entry?: KnowledgeEntry,
): Promise<{ script: ScriptResult; characters: CharacterDesign[] }> {
  const { model, probe } = await chooseOllamaModel(settings, opts.model);
  if (!probe.available || !model) throw new Error(probe.error || 'Ollama is not running or has no models installed');
  const n = clamp(Math.round(opts.durationSec / 10.5), 5, 20);
  const prompt = buildScriptPrompt(opts.topic, opts.format, opts.durationSec, n, entry);
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const content = await ollamaChat(
        settings,
        model,
        [
          { role: 'system', content: 'You are ChronoMyst’s head documentary writer. You write accurate, cinematic, evidence-first historical mystery scripts and always reply with valid JSON only.' },
          { role: 'user', content: attempt === 0 ? prompt : `${prompt}\n\nYour previous reply was not valid JSON matching the schema. Reply with ONLY the JSON object, no markdown.` },
        ],
        { formatJson: true, timeoutMs: 300_000, temperature: 0.55 },
      );
      const raw = extractJson(content);
      return normalizeAiScript(raw, { topic: opts.topic, format: opts.format, durationSec: opts.durationSec, model, entry });
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Ollama script generation failed');
}

export async function generateScript(settings: StudioSettings, opts: ScriptOptions): Promise<GeneratedScript> {
  const durationSec = clampDuration(opts.durationSec);
  const entry = matchKnowledge(opts.topic);
  const warnings: string[] = [];
  const normalizedOpts = { ...opts, durationSec };

  if (normalizedOpts.engine !== 'builtin') {
    try {
      const { script, characters } = await generateWithOllama(settings, normalizedOpts, entry);
      if (characters.some((c) => c.custom)) {
        // Only keep custom AI characters plus the seeds referenced by scenes.
        const used = new Set(script.scenes.flatMap((s) => s.visual.characterIds));
        script.scenes.forEach((s) => {
          s.visual.characterIds = s.visual.characterIds.filter((id) => characters.some((c) => c.id === id));
        });
        void used;
      }
      warnings.push('Script written by the local Ollama model. Check the fact-check tab before publishing.');
      return { script, entry, characters, warnings };
    } catch (err) {
      if (normalizedOpts.engine === 'ollama') {
        throw new Error(`Ollama script generation failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      warnings.push(`Ollama was not available (${err instanceof Error ? err.message : 'unreachable'}). Used the built-in research writer instead.`);
    }
  }

  const builtinEntry = entry ?? unknownTopicEntry(opts.topic);
  const script = writeBuiltinScript({
    entry: builtinEntry,
    format: normalizedOpts.format,
    durationSec,
    topic: opts.topic,
    preferAllBeats: opts.preferAllBeats,
  });
  if (script.warnings?.length) warnings.push(...script.warnings);
  return { script, entry: entry ?? undefined, characters: assembleCharacters(entry), warnings };
}

/** Characters needed for a project (seeds + entry-specific + optional AI-created). */
export function assembleCharacters(entry: KnowledgeEntry | undefined, extra: CharacterDesign[] = []): CharacterDesign[] {
  const map = new Map<string, CharacterDesign>();
  for (const c of SEED_CHARACTERS) map.set(c.id, c);
  for (const c of entry?.characters ?? []) map.set(c.id, c);
  for (const c of extra) map.set(c.id, c);
  return [...map.values()];
}

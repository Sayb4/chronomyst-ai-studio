// Shared data model for ChronoMyst AI Studio (browser + server + Remotion).

export const FPS = 30;
export const MIN_DURATION_SEC = 30;
export const MAX_DURATION_SEC = 1800;

export const FORMATS = {
  '16:9': { id: '16:9', label: 'YouTube long-form', ratio: '16:9', width: 1920, height: 1080 },
  '9:16': { id: '9:16', label: 'YouTube Shorts', ratio: '9:16', width: 1080, height: 1920 },
} as const;
export type FormatId = keyof typeof FORMATS;

export const SCENE_TEMPLATES = [
  'title',
  'narrative',
  'map',
  'character',
  'evidence',
  'quote',
  'timeline',
  'finale',
] as const;
export type SceneTemplate = (typeof SCENE_TEMPLATES)[number];

export const ENVIRONMENTS = [
  'library',
  'desert',
  'temple',
  'sea',
  'city',
  'catacomb',
  'study',
  'harbor',
  'forest',
] as const;
export type EnvironmentId = (typeof ENVIRONMENTS)[number];

export const TIME_OF_DAY = ['dawn', 'day', 'dusk', 'night'] as const;
export type TimeOfDay = (typeof TIME_OF_DAY)[number];

export const CAMERA_MOVES = [
  'push-in',
  'pull-out',
  'pan-left',
  'pan-right',
  'crane-up',
  'orbit',
  'static',
] as const;
export type CameraMove = (typeof CAMERA_MOVES)[number];

export const EXPRESSIONS = [
  'neutral',
  'curious',
  'worried',
  'stern',
  'amazed',
  'sorrowful',
] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export const CHARACTER_POSES = ['stand', 'walk', 'point', 'read', 'torch', 'think'] as const;
export type CharacterPose = (typeof CHARACTER_POSES)[number];

export const CHARACTER_OUTFITS = [
  'robe',
  'tunic',
  'coat',
  'armor',
  'sailor',
  'suit',
  'vestment',
  'explorer',
  'dress',
] as const;
export type CharacterOutfit = (typeof CHARACTER_OUTFITS)[number];

export const CHARACTER_ACCESSORIES = [
  'none',
  'laurel',
  'glasses',
  'hat',
  'helmet',
  'hood',
  'crown',
  'veil',
  'monocle',
] as const;
export type CharacterAccessory = (typeof CHARACTER_ACCESSORIES)[number];

export const HAIR_STYLES = ['short', 'long', 'bun', 'bald', 'curly', 'braided', 'wavy'] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export type SfxKind = 'whoosh' | 'boom' | 'shimmer' | 'page' | 'pulse' | 'chime' | 'storm';

export interface CharacterDesign {
  id: string;
  name: string;
  role: string;
  era: string;
  bio?: string;
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  outfit: CharacterOutfit;
  outfitColor: string;
  trimColor: string;
  accessory: CharacterAccessory;
  beard: boolean;
  seed: number;
  custom?: boolean;
  projectId?: string;
}

export const MAP_REGIONS = [
  'mediterranean',
  'egypt',
  'north-atlantic',
  'british-isles',
  'europe',
  'near-east',
  'americas',
  'world',
] as const;
export type MapRegionId = (typeof MAP_REGIONS)[number];

export interface MapMarker {
  id: string;
  label: string;
  lat: number;
  lng: number;
  note?: string;
  kind?: 'city' | 'event' | 'clue' | 'origin' | 'destination';
}

export interface MapRoute {
  label: string;
  color?: string;
  points: [number, number][]; // [lat, lng]
}

export interface MapConfig {
  region: MapRegionId;
  markers: MapMarker[];
  routes: MapRoute[];
  title?: string;
  showGraticule?: boolean;
}

export type ParticleKind = 'dust' | 'embers' | 'mist' | 'stars' | 'sand' | 'none';

export type SymbolKind = 'scroll' | 'amphora' | 'tablet' | 'compass' | 'skull' | 'letter' | 'crown' | 'astrolabe' | 'sundial';

export interface SceneVisual {
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  camera: CameraMove;
  particles: ParticleKind;
  fog: number; // 0..1
  weather?: 'clear' | 'storm' | 'wind' | 'rain';
  characterIds: string[];
  characterPose?: CharacterPose;
  expression?: Expression;
  characterX?: number; // 0.15..0.85 of frame width
  map?: MapConfig;
  accent?: string;
  symbol?: SymbolKind;
  sourceLabel?: string;
  preferredSide?: 'left' | 'right' | 'center';
}

export interface TimelineItem {
  year: string;
  label: string;
}

export interface Scene {
  id: string;
  template: SceneTemplate;
  chapter?: string;
  title: string;
  kicker: string;
  narration: string;
  onScreenText?: string;
  attribution?: string;
  timelineItems?: TimelineItem[];
  durationSec: number;
  transition: 'fade' | 'dip-to-black' | 'wipe';
  sfx?: SfxKind;
  visual: SceneVisual;
}

export interface ScriptResult {
  title: string;
  subtitle: string;
  logline: string;
  scenes: Scene[];
  engine: 'ollama' | 'builtin';
  model?: string;
  generatedAt: string;
  targetDurationSec: number;
  wordCount: number;
  warnings?: string[];
}

export type SourceType = 'encyclopedia' | 'book' | 'museum' | 'journal' | 'archive' | 'web';

export interface SourceReference {
  id: string;
  title: string;
  publisher: string;
  year?: string;
  url: string;
  type: SourceType;
  note?: string;
}

export type Verdict = 'supported' | 'partly-supported' | 'uncertain' | 'unsupported';

export interface FactCheckItem {
  id: string;
  sceneId?: string;
  sceneTitle?: string;
  claim: string;
  verdict: Verdict;
  explanation: string;
  sourceIds: string[];
}

export interface ResearchFact {
  id: string;
  text: string;
  sourceIds: string[];
}

export interface ResearchResult {
  summary: string;
  facts: ResearchFact[];
  sources: SourceReference[];
  factChecks: FactCheckItem[];
  engine: 'ollama' | 'builtin';
  checkedAt: string;
  supportedCount: number;
  totalCount: number;
  warnings?: string[];
}

export interface CueWord {
  word: string;
  startSec: number;
  endSec: number;
}

export interface Cue {
  id: string;
  sceneId: string;
  startSec: number;
  endSec: number;
  text: string;
  words?: CueWord[];
}

export interface NarrationClip {
  sceneId: string;
  sceneTitle: string;
  file: string;
  durationSec: number;
  text: string;
  engine: 'kokoro' | 'espeak';
  voice: string;
  sampleRate?: number;
}

export interface MusicState {
  file: string;
  durationSec: number;
  title: string;
  mood: string;
  volume: number;
  license: string;
}

export interface SfxCue {
  id: string;
  kind: SfxKind;
  atSec: number;
  file: string;
  volume: number;
}

export interface AudioState {
  narration: NarrationClip[];
  narrationEngine?: 'kokoro' | 'none';
  voice: string;
  speed: number;
  narrationError?: string;
  subtitles: Cue[];
  subtitleMethod?: 'whisper' | 'timed-script';
  music?: MusicState;
  sfx: SfxCue[];
  generatedAt?: string;
}

export type RenderStatus =
  | 'idle'
  | 'queued'
  | 'preparing-audio'
  | 'bundling'
  | 'rendering'
  | 'encoding'
  | 'done'
  | 'error';

export interface RenderState {
  status: RenderStatus;
  progress: number; // 0..1
  outputFile?: string;
  outputUrl?: string;
  sizeBytes?: number;
  startedAt?: string;
  completedAt?: string;
  error?: string;
  gl?: string;
  concurrency?: number;
  logs: string[];
}

export interface ThumbnailState {
  imageUrl: string;
  savedAt: string;
  title: string;
  kicker: string;
  layout: 'cinematic' | 'map' | 'portrait';
  accent: string;
  sceneId?: string;
  width: number;
  height: number;
}

export interface BrandState {
  showWatermark: boolean;
  yearsLabel?: string;
  ratingLabel?: string;
}

export interface SceneTiming {
  scene: Scene;
  index: number;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
}

export interface Project {
  id: string;
  name: string;
  topic: string;
  tagline: string;
  era: string;
  format: FormatId;
  width: number;
  height: number;
  fps: number;
  targetDurationSec: number;
  durationSec: number; // actual timeline duration (sum of scenes)
  script?: ScriptResult;
  research?: ResearchResult;
  scenes: Scene[];
  characters: CharacterDesign[];
  audio: AudioState;
  render: RenderState;
  thumbnail?: ThumbnailState;
  brand: BrandState;
  isDemo?: boolean;
  batchId?: string;
  warnings?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  topic: string;
  format: FormatId;
  durationSec: number;
  updatedAt: string;
  createdAt: string;
  status: 'draft' | 'rendering' | 'rendered' | 'error';
  thumbnailUrl?: string;
  videoUrl?: string;
  isDemo?: boolean;
  sceneCount: number;
  audioReady: boolean;
  renderStatus: RenderStatus;
  renderProgress: number;
}

export interface BatchItem {
  id: string;
  topic: string;
  projectId?: string;
  title: string;
  status: 'queued' | 'generating' | 'audio' | 'rendering' | 'done' | 'error' | 'skipped';
  progress: number;
  error?: string;
  videoUrl?: string;
}

export interface BatchJob {
  id: string;
  createdAt: string;
  updatedAt: string;
  options: {
    format: FormatId;
    durationSec: number;
    voice: string;
    speed: number;
    gl: GlMode;
    concurrency: number;
    render: boolean;
  };
  items: BatchItem[];
  status: 'queued' | 'running' | 'done' | 'error';
}

export type GlMode = 'auto' | 'angle' | 'swangle' | 'vulkan' | 'swiftshader';

export interface StudioSettings {
  ollamaUrl: string;
  ollamaModel: string;
  kokoroUrl: string;
  whisperBackend: 'auto' | 'faster-whisper' | 'none';
  defaultVoice: string;
  defaultSpeed: number;
  defaultGl: GlMode;
  defaultConcurrency: number;
}

export interface CapabilityInfo {
  name: string;
  available: boolean;
  detail: string;
  url?: string;
  models?: string[];
}

export interface HealthInfo {
  app: 'ChronoMyst AI Studio';
  version: string;
  time: string;
  platform: string;
  ffmpeg: CapabilityInfo;
  ollama: CapabilityInfo;
  kokoro: CapabilityInfo;
  whisper: CapabilityInfo;
  browser: CapabilityInfo;
  settings: StudioSettings;
}

export interface CreateProjectRequest {
  topic: string;
  format: FormatId;
  durationSec: number;
  engine?: 'auto' | 'ollama' | 'builtin';
  model?: string;
  isDemoTemplate?: boolean;
}

export interface RenderRequest {
  gl?: GlMode;
  concurrency?: number;
  force?: boolean;
}

export interface BatchRequest {
  topics: string[];
  format: FormatId;
  durationSec: number;
  voice?: string;
  speed?: number;
  gl?: GlMode;
  concurrency?: number;
  render: boolean;
}

export function emptyAudio(voice = 'am_michael'): AudioState {
  return {
    narration: [],
    voice,
    speed: 0.92,
    subtitles: [],
    sfx: [],
  };
}

export function emptyRender(): RenderState {
  return { status: 'idle', progress: 0, logs: [] };
}

export function emptyProject(id: string): Project {
  const now = new Date().toISOString();
  return {
    id,
    name: 'Untitled production',
    topic: '',
    tagline: 'History has secrets. We uncover them.',
    era: '',
    format: '16:9',
    width: 1920,
    height: 1080,
    fps: FPS,
    targetDurationSec: 60,
    durationSec: 0,
    scenes: [],
    characters: [],
    audio: emptyAudio(),
    render: emptyRender(),
    brand: { showWatermark: true, ratingLabel: 'HISTORICAL DOCUMENTARY' },
    createdAt: now,
    updatedAt: now,
  };
}

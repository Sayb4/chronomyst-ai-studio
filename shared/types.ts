export const FPS = 30;
export const MIN_DURATION_SEC = 30;
export const MAX_DURATION_SEC = 1800;

export const FORMATS = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1440 },
};

export type FormatId = '16:9' | '9:16';

export const SCENE_TEMPLATES = [
  'title',
  'narrative',
  'map',
  'character',
  'evidence',
  'quote',
  'timeline',
  'finale',
];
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
];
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
];
export type CameraMove = (typeof CAMERA_MOVES)[number];

export const EXPRESSIONS = [
  'neutral',
  'curious',
  'thinking',
  'smiling',
  'concerned',
  'sad',
];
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
];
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
];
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
  custom: boolean;
}

export interface Scene {
  id: string;
  template: SceneTemplate;
  chapter?: string;
  title: string;
  kicker?: string;
  narration: string;
  onScreenText?: string;
  attribution?: string;
  timelineItems?: TimelineItem[];
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  camera: CameraMove;
  particles?: ParticleKind;
  fog?: number;
  weather?: Weather;
  symbol?: SymbolKind;
  characterIds: string[];
  map?: MapConfig;
}

export interface TimelineItem {
  year?: string;
  label?: string;
}

export interface ScriptResult {
  title: string;
  subtitle: string;
  logline: string;
  scenes: Scene[];
  engine: string;
  model?: string;
  generatedAt: string;
  targetDurationSec: number;
  wordCount: number;
}

export type Verdict = 'supported' | 'partly-supported' | 'uncertain' | 'unsupported';

export interface FactCheckItem {
  id: string;
  sceneId: string;
  sceneTitle: string;
  claim: string;
  verdict: Verdict;
  explanation?: string;
  sourceIds?: string[];
}

export interface ResearchFact {
  text: string;
  sourceId: string;
}

export interface ResearchResult {
  summary: string;
  facts: ResearchFact[];
  sources: SourceReference[];
  factChecks: FactCheckItem[];
}

export interface SourceReference {
  id: string;
  publisher: string;
  title: string;
  url?: string;
}

export type ParticleKind = 'dust' | 'embers' | 'mist' | 'stars' | 'sand' | 'none';

export type SymbolKind = 'scroll' | 'amphora' | 'tablet' | 'compass' | 'skull' | 'letter' | 'crown' | 'astrolabe' | 'sundial';

export interface SceneVisual {
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  camera: CameraMove;
  particles?: ParticleKind;
  fog?: number;
  weather?: Weather;
  characterIds: string[];
  characterPose?: CharacterPose;
  expression?: Expression;
  characterX?: number;
  preferredSide?: 'left' | 'right' | 'center';
  map?: MapConfig;
  accent?: string;
  symbol?: SymbolKind;
  sourceLabel?: string;
}

export interface MapConfig {
  region: MapRegionId;
  title?: string;
  markers: MapMarker[];
  routes: MapRoute[];
}

export interface MapMarker {
  id: string;
  label: string;
  lat: number;
  lng: number;
  note?: string;
  kind: 'city' | 'event' | 'clue' | 'origin' | 'destination';
}

export interface MapRoute {
  label: string;
  points: [number, number][];
}

export interface MapRegionId = keyof typeof MAP_REGIONS;

export const MAP_REGIONS = [
  'mediterranean',
  'egypt',
  'north-atlantic',
  'british-isles',
  'europe',
  'near-east',
  'americas',
  'world',
];

export interface AudioState {
  narration: NarrationClip[];
  music?: MusicState;
  subtitles: Cue[];
  sfx: SfxCue[];
}

export interface NarrationClip {
  sceneId: string;
  text: string;
  durationSec: number;
  file?: string;
}

export interface MusicState {
  file?: string;
  durationSec?: number;
}

export interface SfxCue {
  kind: SfxKind;
  startSec: number;
  endSec: number;
}

export interface RenderState {
  status: RenderStatus;
  progress: number;
  logs: string[];
  outputFile?: string;
  outputUrl?: string;
  sizeBytes?: number;
  error?: string;
  startedAt?: string;
  gl?: GlMode;
  concurrency?: number;
  finishedAt?: string;
}

export type RenderStatus = 'idle' | 'preparing-audio' | 'bundling' | 'rendering' | 'encoding' | 'done' | 'error';

export interface StudioSettings {
  defaultGl: GlMode;
  defaultConcurrency: number;
  defaultVoice: string;
  defaultSpeed: number;
  ollamaUrl: string;
  ollamaModel?: string;
  kokoroUrl?: string;
  whisperBackend?: 'none' | 'faster-whisper';
}

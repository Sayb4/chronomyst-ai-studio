import type {
  CameraMove,
  CharacterDesign,
  EnvironmentId,
  MapConfig,
  MapRegionId,
  ParticleKind,
  SceneTemplate,
  SfxKind,
  SourceReference,
  TimeOfDay,
  TimelineItem,
  Verdict,
} from '../types';

export interface BeatCheck {
  claim: string;
  verdict: Verdict;
  explanation: string;
  sourceIds: string[];
}

export interface ScriptBeat {
  key: string;
  template: SceneTemplate;
  chapter?: string;
  title: string;
  kicker: string;
  narration: string;
  onScreenText?: string;
  attribution?: string;
  timelineItems?: TimelineItem[];
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  camera: CameraMove;
  particles: ParticleKind;
  fog: number;
  weather?: 'clear' | 'storm' | 'wind' | 'rain';
  symbol?: 'scroll' | 'amphora' | 'tablet' | 'compass' | 'skull' | 'letter' | 'crown' | 'astrolabe' | 'sundial';
  characterIds: string[];
  characterPose?: 'stand' | 'walk' | 'point' | 'read' | 'torch' | 'think';
  expression?: 'neutral' | 'curious' | 'worried' | 'stern' | 'amazed' | 'sorrowful';
  characterX?: number;
  preferredSide?: 'left' | 'right' | 'center';
  sourceLabel?: string;
  sfx: SfxKind;
  transition: 'fade' | 'dip-to-black' | 'wipe';
  check?: BeatCheck;
}

export interface KnowledgeFact {
  id: string;
  text: string;
  sourceIds: string[];
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  aliases: string[];
  subtitle: string;
  era: string;
  region: MapRegionId;
  logline: string;
  accent: string;
  musicMood: 'mystery' | 'somber' | 'adventure' | 'wonder';
  environment: EnvironmentId;
  timeOfDay: TimeOfDay;
  map: MapConfig;
  sources: SourceReference[];
  facts: KnowledgeFact[];
  beats: ScriptBeat[];
  timelineItems?: TimelineItem[];
  characters?: CharacterDesign[];
}

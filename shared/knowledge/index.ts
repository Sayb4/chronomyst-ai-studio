import type { FormatId, Scene, ScriptResult, SourceReference } from '../types';
import { round2, uid, wordCount } from '../utils';
import { ANTIKYTHERA } from './antikythera';
import { LIBRARY_OF_ALEXANDRIA } from './library';
import { MARY_CELESTE } from './maryCeleste';
import { PRINCES_IN_TOWER } from './princes';
import { ROANOKE } from './roanoke';
import type { KnowledgeEntry, ScriptBeat } from './types';

export type { KnowledgeEntry, ScriptBeat, BeatCheck, KnowledgeFact } from './types';

export const KNOWLEDGE_ENTRIES: KnowledgeEntry[] = [
  MARY_CELESTE,
  ROANOKE,
  PRINCES_IN_TOWER,
  ANTIKYTHERA,
  LIBRARY_OF_ALEXANDRIA,
];

export const DEMO_PROJECT_ID = 'demo-library-alexandria';
export const DEMO_ENTRY_ID = 'library-alexandria';

export function normalizeTopic(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function matchKnowledge(topic: string): KnowledgeEntry | undefined {
  const norm = normalizeTopic(topic);
  if (!norm) return undefined;
  let best: { entry: KnowledgeEntry; score: number } | undefined;
  for (const entry of KNOWLEDGE_ENTRIES) {
    for (const alias of [entry.id.replace(/-/g, ' '), entry.title, ...entry.aliases]) {
      const a = normalizeTopic(alias);
      if (!a) continue;
      let score = 0;
      if (norm === a) score = 100;
      else if (norm.includes(a)) score = 70 + a.length;
      else if (a.includes(norm) && norm.length >= 4) score = 50 + norm.length;
      if (score > 0 && (!best || score > best.score)) best = { entry, score };
    }
  }
  return best?.entry;
}

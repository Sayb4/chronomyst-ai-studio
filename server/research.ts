import type { Project, Scene, StudioSettings } from '../shared/types';
import { matchKnowledge } from '../shared/knowledge';

export async function buildResearch(
  settings: StudioSettings,
  script: any,
  scenes: Scene[],
  entry: any,
  topic: string,
  opts: { useOllama?: boolean } = {},
): Promise<any> {
  const knowledge = entry ?? matchKnowledge(topic);
  const sources = knowledge?.sources ?? [];
  const facts = knowledge?.facts ?? [];
  const factChecks = (knowledge?.factChecks ?? []).map((fc: any) => ({
    id: fc.id,
    sceneId: fc.sceneId,
    sceneTitle: fc.sceneTitle,
    claim: fc.claim,
    verdict: fc.verdict,
    explanation: fc.explanation,
    sourceIds: fc.sourceIds ?? [],
  }));
  return {
    summary: knowledge?.summary ?? `Research dossier for ${topic}`,
    facts,
    sources,
    factChecks,
    engine: opts.useOllama ? 'ollama' : 'builtin',
    checkedAt: new Date().toISOString(),
    supportedCount: factChecks.filter((fc: any) => fc.verdict === 'supported').length,
    totalCount: factChecks.length,
    warnings: [],
  };
}

import type {
  FactCheckItem,
  ResearchFact,
  ResearchResult,
  Scene,
  ScriptResult,
  SourceReference,
  StudioSettings,
  Verdict,
} from '../shared/types';
import type { KnowledgeEntry } from '../shared/knowledge';
import { clamp, uid } from '../shared/utils';
import { chooseOllamaModel, extractJson, ollamaChat } from './ai';

function normText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function openSearchSources(topic: string): SourceReference[] {
  const q = encodeURIComponent(topic.trim() || 'history mystery');
  return [
    { id: 'src_open_wiki', title: `Search Wikipedia: ${topic}`, publisher: 'Wikipedia', url: `https://en.wikipedia.org/w/index.php?search=${q}`, type: 'encyclopedia', note: 'Use the cited references inside matching articles.' },
    { id: 'src_open_brit', title: `Search Encyclopaedia Britannica: ${topic}`, publisher: 'Encyclopaedia Britannica', url: `https://www.britannica.com/search?query=${q}`, type: 'encyclopedia', note: 'Encyclopedia entries with editorial review.' },
    { id: 'src_open_whe', title: `Search World History Encyclopedia: ${topic}`, publisher: 'World History Encyclopedia', url: `https://www.worldhistory.org/search/?q=${q}`, type: 'encyclopedia', note: 'Peer-reviewed-style historical overviews.' },
  ];
}

function heuristicResearch(entry: KnowledgeEntry, scenes: Scene[], engine: 'builtin' | 'ollama', extraWarnings: string[] = []): ResearchResult {
  const sources = entry.sources.map((s) => ({ ...s }));
  const sourceIds = new Set(sources.map((s) => s.id));
  const isOpen = entry.id.startsWith('open-');
  const checks: FactCheckItem[] = scenes.map((scene) => {
    const claim = scene.narration.trim().slice(0, 260);
    const fallbackSources = sources.slice(0, 2).map((s) => s.id);
    if (isOpen) {
      return {
        id: uid('fc'),
        sceneId: scene.id,
        sceneTitle: scene.title,
        claim,
        verdict: 'uncertain' as Verdict,
        explanation: 'No curated dossier exists for this topic, so this statement is not verified. Read the search sources and add verified references before publishing.',
        sourceIds: fallbackSources,
      };
    }
    const norm = normText(scene.narration);
    const beat = entry.beats.find((b) => normText(b.narration) === norm);
    if (beat?.check) {
      return {
        id: uid('fc'),
        sceneId: scene.id,
        sceneTitle: scene.title,
        claim: beat.check.claim,
        verdict: beat.check.verdict,
        explanation: beat.check.explanation,
        sourceIds: beat.check.sourceIds.filter((id) => sourceIds.has(id)),
      };
    }
    const fact = entry.facts.find((f) => normText(f.text) === norm);
    if (fact) {
      return {
        id: uid('fc'),
        sceneId: scene.id,
        sceneTitle: scene.title,
        claim: fact.text,
        verdict: 'supported',
        explanation: 'Archive context fact from the curated dossier.',
        sourceIds: fact.sourceIds.filter((id) => sourceIds.has(id)),
      };
    }
    if (scene.template === 'quote' && (scene.attribution || '').toUpperCase().includes('INTERPRETATION')) {
      return {
        id: uid('fc'),
        sceneId: scene.id,
        sceneTitle: scene.title,
        claim,
        verdict: 'partly-supported',
        explanation: 'Interpretive commentary, not a factual assertion. It is presented as the historian’s question.',
        sourceIds: fallbackSources,
      };
    }
    return {
      id: uid('fc'),
      sceneId: scene.id,
      sceneTitle: scene.title,
      claim,
      verdict: 'uncertain',
      explanation: 'This narration has been edited or generated and does not match a curated check. Verify it against the attached sources, or use Ollama-assisted fact-checking.',
      sourceIds: fallbackSources,
    };
  });
  const supportedCount = checks.filter((c) => c.verdict === 'supported').length;
  const facts: ResearchFact[] = entry.facts.map((f) => ({ ...f, sourceIds: f.sourceIds.filter((id) => sourceIds.has(id)) }));
  const summary = isOpen
    ? `No curated dossier matched this topic. ${sources.length} open search sources are provided. All ${checks.length} scene claims are marked uncertain until you verify them.`
    : `${supportedCount} of ${checks.length} scene claims are fully supported by the curated dossier for “${entry.title}”. ${checks.filter((c) => c.verdict === 'partly-supported').length} are marked partly supported and ${checks.filter((c) => c.verdict === 'uncertain').length} need review. ${facts.length} research notes and ${sources.length} sources are attached.`;
  return {
    summary,
    facts,
    sources,
    factChecks: checks,
    engine,
    checkedAt: new Date().toISOString(),
    supportedCount,
    totalCount: checks.length,
    warnings: extraWarnings,
  };
}

export function buildCuratedResearch(entry: KnowledgeEntry | undefined, scenes: Scene[], topic: string, extraWarnings: string[] = []): ResearchResult {
  const useEntry = entry ?? { ...emptyEntryFor(topic), ...openEntry(topic) };
  const result = heuristicResearch(useEntry, scenes, 'builtin', extraWarnings);
  return result;
}

function emptyEntryFor(topic: string): KnowledgeEntry {
  return {
    id: `open-${topic}`,
    title: topic,
    aliases: [],
    subtitle: '',
    era: '',
    region: 'world',
    logline: '',
    accent: '#d6a64a',
    musicMood: 'mystery',
    environment: 'study',
    timeOfDay: 'dusk',
    map: { region: 'world', markers: [], routes: [], title: 'Locate the case' },
    sources: [],
    facts: [],
    beats: [],
  };
}

function openEntry(topic: string): KnowledgeEntry {
  return {
    ...emptyEntryFor(topic),
    sources: openSearchSources(topic),
    facts: [{ id: 'f_open_1', text: 'This topic has no curated dossier in the offline archive. Use the open search sources to gather references.', sourceIds: ['src_open_wiki', 'src_open_brit'] }],
  };
}

const VERDICT_SET: Verdict[] = ['supported', 'partly-supported', 'uncertain', 'unsupported'];

async function ollamaFactCheck(
  settings: StudioSettings,
  script: ScriptResult,
  entry: KnowledgeEntry | undefined,
  topic: string,
): Promise<ResearchResult> {
  const { model, probe } = await chooseOllamaModel(settings);
  if (!probe.available || !model) throw new Error(probe.error || 'Ollama unavailable');
  const sources: SourceReference[] = entry ? [...entry.sources] : openSearchSources(topic);
  const prompt = `You are ChronoMyst's fact-checking editor. Review each scene narration below for historical accuracy, calibration and overclaiming.
Topic: ${topic}
${entry ? `Curated reference facts:\n${entry.facts.map((f) => `- ${f.text}`).join('\n')}` : 'No curated dossier is available. Be conservative: mark claims you cannot support from well-established knowledge as "uncertain".'}
Sources available (use only these ids in sourceIds):
${sources.map((s) => `- [${s.id}] ${s.publisher}: ${s.title} (${s.url})`).join('\n')}

Scenes:
${script.scenes.map((s, i) => `[${i}] (${s.template}) ${s.title}: ${s.narration}`).join('\n')}

Return ONLY JSON:
{
  "summary": "2-3 sentence fact-check summary",
  "facts": [{ "text": "one verified supporting fact", "sourceIds": ["id"] }],
  "checks": [{ "sceneIndex": 0, "claim": "the core factual claim of this scene", "verdict": "supported|partly-supported|uncertain|unsupported", "explanation": "why, including nuance", "sourceIds": ["id"] }]
}
Include exactly one check for every scene index (0..${script.scenes.length - 1}). Never mark something "supported" unless it is well established. Use "partly-supported" when a claim is overstated or one interpretation among several. Do not invent quotations or numbers.`;
  const content = await ollamaChat(
    settings,
    model,
    [
      { role: 'system', content: 'You are a rigorous historical fact-checker. Reply with valid JSON only.' },
      { role: 'user', content: prompt },
    ],
    { formatJson: true, timeoutMs: 180_000, temperature: 0.2 },
  );
  const raw = extractJson(content) as Record<string, unknown>;
  const rawChecks = Array.isArray(raw.checks) ? (raw.checks as Record<string, unknown>[]) : [];
  const validSourceIds = new Set(sources.map((s) => s.id));
  const cleanSourceIds = (v: unknown) =>
    (Array.isArray(v) ? v : []).map((x) => String(x)).filter((id) => validSourceIds.has(id));
  const byIndex = new Map<number, Record<string, unknown>>();
  for (const c of rawChecks) {
    const idx = Number(c.sceneIndex);
    if (Number.isInteger(idx) && idx >= 0 && idx < script.scenes.length) byIndex.set(idx, c);
  }
  const checks: FactCheckItem[] = script.scenes.map((scene, i) => {
    const c = byIndex.get(i);
    const verdict = VERDICT_SET.includes(c?.verdict as Verdict) ? (c?.verdict as Verdict) : 'uncertain';
    const ids = cleanSourceIds(c?.sourceIds);
    return {
      id: uid('fc'),
      sceneId: scene.id,
      sceneTitle: scene.title,
      claim: String(c?.claim || scene.narration).slice(0, 260),
      verdict,
      explanation: String(c?.explanation || 'The model did not return a check for this scene. Treat it as unverified.').slice(0, 700),
      sourceIds: ids.length ? ids : sources.slice(0, 2).map((s) => s.id),
    };
  });
  const factsRaw = Array.isArray(raw.facts) ? (raw.facts as Record<string, unknown>[]) : [];
  const facts: ResearchFact[] = factsRaw
    .map((f) => ({ id: uid('rf'), text: String(f.text || '').slice(0, 400), sourceIds: cleanSourceIds(f.sourceIds) }))
    .filter((f) => f.text);
  for (const f of entry?.facts ?? []) {
    if (!facts.some((x) => normText(x.text) === normText(f.text))) facts.push({ ...f });
  }
  const supportedCount = checks.filter((c) => c.verdict === 'supported').length;
  return {
    summary: String(raw.summary || `${supportedCount} of ${checks.length} scene claims are fully supported.`).slice(0, 800),
    facts,
    sources,
    factChecks: checks,
    engine: 'ollama',
    checkedAt: new Date().toISOString(),
    supportedCount,
    totalCount: checks.length,
    warnings: ['AI-assisted fact-check by the local model. It can be wrong. Open the cited sources and confirm each claim before publishing.'],
  };
}

export async function buildResearch(
  settings: StudioSettings,
  script: ScriptResult,
  scenes: Scene[],
  entry: KnowledgeEntry | undefined,
  topic: string,
  opts: { useOllama?: boolean } = {},
): Promise<ResearchResult> {
  if (script.engine === 'ollama' && opts.useOllama !== false) {
    try {
      return await ollamaFactCheck(settings, { ...script, scenes }, entry, topic);
    } catch (err) {
      const base = entry ? heuristicResearch(entry, scenes, 'builtin', []) : heuristicResearch({ ...emptyEntryFor(topic), ...openEntry(topic) }, scenes, 'builtin', []);
      base.warnings = [
        ...(base.warnings ?? []),
        `Ollama fact-check failed (${err instanceof Error ? err.message : 'unknown error'}). Curated/uncertain checks are shown instead.`,
      ];
      return base;
    }
  }
  const target = entry ?? ({ ...emptyEntryFor(topic), ...openEntry(topic) } as KnowledgeEntry);
  const result = heuristicResearch(target, scenes, 'builtin', []);
  // Clamp texts defensively.
  result.factChecks.forEach((c) => {
    c.claim = clamp(c.claim.length, 0, 999) ? c.claim.slice(0, 260) : c.claim;
  });
  return result;
}

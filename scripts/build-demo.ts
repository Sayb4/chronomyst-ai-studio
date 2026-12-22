/**
 * Builds the 60-second ChronoMyst demo film project:
 *  - writes the curated Library of Alexandria script and storyboard
 *  - builds the sourced fact-check
 *  - synthesizes Kokoro narration, procedural music and SFX
 *  - aligns animated subtitles with Whisper (word timings)
 *  - tunes the narration speed so the finished timeline is ~60 seconds
 *
 * Usage: npm run demo            (or: npx tsx scripts/build-demo.ts)
 * Optional environment: DEMO_SPEED=0.95  DEMO_WHISPER=0 (disable Whisper)
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEMO_PROJECT_ID } from '../shared/knowledge';
import { LIBRARY_OF_ALEXANDRIA } from '../shared/knowledge/library';
import { totalDuration } from '../shared/utils';
import { DATA_DIR, ensureDirs, loadSettings } from '../server/config';
import { createProject, ensureProjectAudio } from '../server/pipeline';
import { deleteProject, loadProject, projectDir, saveProject } from '../server/store';
import type { Project } from '../shared/types';

const TARGET_SEC = 60;
const ACCEPT_LOW = 58.4;
const ACCEPT_HIGH = 61.9;

async function main(): Promise<void> {
  ensureDirs();
  const settings = loadSettings();
  const useWhisper = process.env.DEMO_WHISPER !== '0' && !process.argv.includes('--no-whisper');
  const requestedSpeed = Number(process.env.DEMO_SPEED || 0);
  let speed = Number.isFinite(requestedSpeed) && requestedSpeed > 0 ? Math.min(1.3, Math.max(0.75, requestedSpeed)) : 0.95;

  console.log('[demo] Creating fresh 60-second demo project…');
  // Start clean so renders and audio from older builds cannot leak into the new demo.
  if (fs.existsSync(projectDir(DEMO_PROJECT_ID))) deleteProject(DEMO_PROJECT_ID);

  const created = await createProject(
    {
      topic: LIBRARY_OF_ALEXANDRIA.title,
      format: '16:9',
      durationSec: TARGET_SEC,
      engine: 'builtin',
      isDemoTemplate: true,
    },
    settings,
  );
  const originalId = created.project.id;
  deleteProject(originalId);

  let project: Project = {
    ...created.project,
    id: DEMO_PROJECT_ID,
    name: LIBRARY_OF_ALEXANDRIA.title,
    isDemo: true,
    topic: LIBRARY_OF_ALEXANDRIA.title,
    tagline: 'History has secrets. We uncover them.',
    targetDurationSec: TARGET_SEC,
    warnings: created.warnings.filter((w) => !/Ollama/i.test(w)),
  };
  saveProject(project);
  console.log(`[demo] Script ready: ${project.scenes.length} scenes, ${project.research?.factChecks.length ?? 0} fact checks, ${project.research?.sources.length ?? 0} sources.`);

  let warnings: string[] = [];
  let attempt = 0;
  while (attempt < 4) {
    attempt += 1;
    // Reset scene durations to the scripted baseline so a faster narration pass can shorten the film.
    const resetScenes = project.scenes.map((s, i) => ({ ...s, durationSec: baseDurations[i] ?? s.durationSec }));
    const reset: Project = {
      ...project,
      scenes: resetScenes,
      durationSec: totalDuration(resetScenes),
      script: project.script ? { ...project.script, scenes: resetScenes, wordCount: resetScenes.reduce((n, s) => n + s.narration.trim().split(/\s+/).filter(Boolean).length, 0) } : project.script,
    };
    saveProject(reset);

    console.log(`[demo] Audio pass ${attempt}: voice bm_george, speed ${speed.toFixed(2)}x, Whisper ${useWhisper ? 'on' : 'off'}…`);
    const result = await ensureProjectAudio(
      DEMO_PROJECT_ID,
      { voice: 'bm_george', speed, useWhisper, force: true, onLog: (line) => console.log(`[audio] ${line}`) },
      settings,
    );
    project = result.project;
    warnings = result.warnings;
    const dur = project.durationSec;
    console.log(`[demo] Pass ${attempt} finished: timeline ${dur.toFixed(2)}s (target ${TARGET_SEC}s), subtitles ${project.audio.subtitles.length} via ${project.audio.subtitleMethod || 'n/a'}.`);
    if (dur >= ACCEPT_LOW && dur <= ACCEPT_HIGH) break;

    const sceneCount = project.scenes.length;
    const tail = sceneCount * 0.8;
    const speech = Math.max(1, dur - tail);
    const desiredSpeech = Math.max(1, TARGET_SEC - tail);
    let next = Math.round(speed * (speech / desiredSpeech) * 100) / 100;
    next = Math.min(1.3, Math.max(0.75, next));
    if (Math.abs(next - speed) < 0.01) {
      console.log('[demo] Speed change would be negligible; keeping this take.');
      break;
    }
    console.log(`[demo] Adjusting narration speed ${speed.toFixed(2)}x → ${next.toFixed(2)}x to land near ${TARGET_SEC}s.`);
    speed = next;
  }

  const final = loadProject(DEMO_PROJECT_ID)!.project;
  const fresh = {
    narration: final.audio.narration.length,
    scenes: final.scenes.length,
    subtitles: final.audio.subtitles.length,
    subtitleMethod: final.audio.subtitleMethod,
    musicSec: final.audio.music?.durationSec,
    wordTimings: final.audio.subtitles.filter((c) => c.words && c.words.length > 0).reduce((n, c) => n + (c.words?.length ?? 0), 0),
  };
  const report = {
    id: final.id,
    name: final.name,
    durationSec: final.durationSec,
    targetDurationSec: TARGET_SEC,
    speed: final.audio.speed,
    voice: final.audio.voice,
    engine: final.script?.engine,
    scenes: final.scenes.map((s) => ({ title: s.title, template: s.template, durationSec: s.durationSec })),
    audio: fresh,
    warnings,
    builtAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(DATA_DIR, 'demo-build.json'), JSON.stringify(report, null, 2));
  console.log('[demo] Final:', JSON.stringify({ durationSec: final.durationSec, speed: final.audio.speed, ...fresh }, null, 1));
  if (warnings.length) console.log('[demo] Warnings:', warnings.join(' | '));
  console.log(`[demo] Project saved at data/projects/${DEMO_PROJECT_ID}/project.json`);
}

main().catch((err) => {
  console.error('[demo] FAILED:', err instanceof Error ? err.stack || err.message : err);
  process.exitCode = 1;
});

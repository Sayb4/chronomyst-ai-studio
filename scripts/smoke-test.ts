/**
 * ChronoMyst AI Studio - API smoke test.
 *
 * Requires the API server to be running (npm run dev:api, npm run dev or npm start).
 * Usage:
 *   npm run smoke                 core API checks (no TTS needed)
 *   npm run smoke -- --full       also checks Kokoro narration + Whisper + batch
 *   npm run smoke -- --keep       keep the test project and batch projects
 * Environment:
 *   CHRONOMYST_API=http://127.0.0.1:8787
 */
const API = (process.env.CHRONOMYST_API || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const FULL = process.argv.includes('--full');
const KEEP = process.argv.includes('--keep');

let passed = 0;
let failed = 0;
const failures: string[] = [];
const cleanupProjects: string[] = [];

function check(name: string, ok: boolean, detail = ''): void {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function api(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init?.timeoutMs ?? 120_000);
  try {
    const res = await fetch(`${API}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      throw new Error(`${init?.method || 'GET'} ${path} -> HTTP ${res.status}: ${json?.error || text.slice(0, 200)}`);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function isDeleted(id: string): Promise<boolean> {
  try {
    await api(`/api/projects/${id}`);
    return false;
  } catch {
    return true;
  }
}

async function main(): Promise<void> {
  console.log(`ChronoMyst smoke test against ${API}${FULL ? ' (full: includes TTS + batch)' : ''}\n`);

  // 1. Health
  const health = await api('/api/health');
  check('API health responds', Boolean(health?.app), `${health?.app} ${health?.version || ''}`);
  check('FFmpeg is available', Boolean(health?.ffmpeg?.available), health?.ffmpeg?.detail?.slice(0, 48) || '');
  console.log(
    `INFO  local engines: ollama=${health?.ollama?.available ? 'on' : 'off'}, kokoro=${health?.kokoro?.available ? 'on' : 'off'}, whisper=${health?.whisper?.available ? 'on' : 'off'}, remotion-browser=${health?.browser?.available ? 'on' : 'off'}`,
  );

  // 2. Create a project from a curated topic
  const created = await api('/api/projects', {
    method: 'POST',
    body: JSON.stringify({ topic: 'The Antikythera Mechanism', format: '16:9', durationSec: 30, engine: 'builtin' }),
  });
  const id = String(created?.project?.id || '');
  if (id) cleanupProjects.push(id);
  const project = created?.project;
  check('Create project returns a project', Boolean(id), id);
  if (!project) throw new Error('Cannot continue without a project');
  check('Script and storyboard are generated', project.scenes?.length >= 3 && project.script?.scenes?.length >= 3, `${project.scenes?.length} scenes, ${project.script?.wordCount ?? '?'} words`);
  check('Duration stays inside 30 s – 30 min', project.durationSec >= 30 && project.durationSec <= 1800, `${Number(project.durationSec).toFixed(1)} s`);
  check('Format is 1920x1080 at 30 FPS', project.width === 1920 && project.height === 1080 && project.fps === 30, `${project.width}x${project.height} @ ${project.fps}`);
  check('Fact-check has claims and sources', project.research?.factChecks?.length > 0 && project.research?.sources?.length > 0, `${project.research?.factChecks?.length} claims, ${project.research?.sources?.length} sources`);
  check('Sources include real URLs', (project.research?.sources || []).every((s: any) => /^https?:\/\//.test(String(s.url))));
  check('Procedural cast and environments exist', project.characters?.length > 0 && project.scenes.every((s: any) => Boolean(s.visual?.environment)), `${project.characters?.length} characters`);
  check('Script-timed subtitle fallback exists', project.audio?.subtitles?.length > 0, `${project.audio?.subtitles?.length} cues`);

  // 3. Load + save (autosave endpoint)
  const loaded = await api(`/api/projects/${id}`);
  check('Load project from disk', loaded?.project?.id === id && loaded?.recovered === false);
  const edited = {
    ...loaded.project,
    name: `${loaded.project.name} (smoke edit)`,
    scenes: loaded.project.scenes.map((s: any, i: number) => (i === 0 ? { ...s, title: `${s.title} · edited` } : s)),
  };
  const saved = await api(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(edited) });
  const savedTitle = saved?.project?.scenes?.[0]?.title || '';
  check('Save project edits', String(saved?.project?.name).includes('(smoke edit)') && savedTitle.endsWith('· edited'), savedTitle);

  // 4. Script regenerate + fact-check refresh
  const regenerated = await api(`/api/projects/${id}/script/regenerate`, {
    method: 'POST',
    body: JSON.stringify({ engine: 'builtin', durationSec: 30 }),
  });
  check('Regenerate script', regenerated?.project?.scenes?.length >= 3, `${regenerated?.project?.scenes?.length} scenes`);
  const researched = await api(`/api/projects/${id}/research`, { method: 'POST', body: JSON.stringify({}) });
  check('Re-run fact-check', researched?.project?.research?.factChecks?.length > 0, `${researched?.project?.research?.factChecks?.length} claims`);

  // 5. Thumbnail save + media download
  const png1x1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';
  const thumbnail = await api(`/api/projects/${id}/thumbnail`, {
    method: 'POST',
    body: JSON.stringify({ imageDataUrl: png1x1, meta: { title: 'Smoke Test', kicker: 'CHRONOMYST', layout: 'cinematic', accent: '#d6a64a' } }),
  });
  const thumbUrl = String(thumbnail?.project?.thumbnail?.imageUrl || '');
  check('Save thumbnail', thumbUrl.startsWith('/media/'), thumbUrl.split('?')[0]);
  if (thumbUrl) {
    const imgRes = await fetch(`${API}${thumbUrl}`);
    const buf = await imgRes.arrayBuffer();
    check('Thumbnail media is served', imgRes.ok && buf.byteLength > 50, `${imgRes.status}, ${buf.byteLength} bytes`);
  }

  // 6. Character library (save / list / delete)
  const library = await api('/api/library/characters');
  check('Character library loads', Array.isArray(library?.characters) && library.characters.length > 0, `${library?.characters?.length} characters`);
  const sourceChar = project.characters[0];
  const customId = `lib_smoke_${Date.now().toString(36)}`;
  const charSaved = await api('/api/library/characters', {
    method: 'POST',
    body: JSON.stringify({ ...sourceChar, id: customId, name: 'Smoke Test Scribe' }),
  });
  check('Save custom character to library', charSaved?.character?.id === customId, charSaved?.character?.name);
  const charDeleted = await api(`/api/library/characters/${customId}`, { method: 'DELETE' });
  check('Delete custom library character', charDeleted?.ok === true);

  // 7. Duplicate + delete
  const duplicated = await api(`/api/projects/${id}/duplicate`, { method: 'POST', body: JSON.stringify({}) });
  const copyId = String(duplicated?.project?.id || '');
  if (copyId) cleanupProjects.push(copyId);
  check('Duplicate project', Boolean(copyId) && copyId !== id && duplicated?.project?.scenes?.length === regenerated?.project?.scenes?.length, copyId);
  if (copyId) {
    await api(`/api/projects/${copyId}`, { method: 'DELETE' });
    check('Delete duplicated project', await isDeleted(copyId));
    cleanupProjects.splice(cleanupProjects.indexOf(copyId), 1);
  }

  // 8. Shorts format check (9:16)
  const short = await api('/api/projects', {
    method: 'POST',
    body: JSON.stringify({ topic: 'The Mary Celeste', format: '9:16', durationSec: 30, engine: 'auto' }),
  });
  const shortId = String(short?.project?.id || '');
  if (shortId) cleanupProjects.push(shortId);
  check('Create 9:16 Shorts project', short?.project?.width === 1080 && short?.project?.height === 1920 && short?.project?.format === '9:16', `${short?.project?.width}x${short?.project?.height}`);
  check('Duration clamps to the allowed range', (await api('/api/projects', { method: 'POST', body: JSON.stringify({ topic: 'The Princes in the Tower', format: '16:9', durationSec: 5, engine: 'builtin' }) }).then((r: any) => { if (r?.project?.id) cleanupProjects.push(r.project.id); return r?.project?.durationSec; })) === 30);

  // 9. Narration + Whisper alignment through Kokoro (optional, --full)
  if (FULL) {
    console.log('\n-- Full checks: Kokoro TTS, Whisper, music/SFX, batch --');
    if (!health?.kokoro?.available) {
      check('Kokoro TTS is reachable', false, 'start Kokoro first (start-kokoro.bat / npm run kokoro)');
    } else {
      const t0 = Date.now();
      const audioRes = await api(`/api/projects/${id}/audio`, {
        method: 'POST',
        body: JSON.stringify({ voice: 'bm_george', speed: 0.95, useWhisper: true }),
        timeoutMs: 300_000,
      });
      const p = audioRes?.project;
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      check('Kokoro narration for every scene', p?.audio?.narration?.length === p?.scenes?.length, `${p?.audio?.narration?.length}/${p?.scenes?.length} clips in ${secs} s`);
      check('Original music is generated', Boolean(p?.audio?.music?.file) && p.audio.music.durationSec > 1, `${Number(p?.audio?.music?.durationSec || 0).toFixed(1)} s`);
      check('Sound effects are generated', (p?.audio?.sfx?.length || 0) > 0, `${p?.audio?.sfx?.length} cues`);
      check('Subtitles are aligned', (p?.audio?.subtitles?.length || 0) > 0, `${p?.audio?.subtitles?.length} cues via ${p?.audio?.subtitleMethod || 'n/a'}`);
      if (p?.audio?.subtitleMethod === 'whisper') {
        const wordCues = (p.audio.subtitles || []).filter((c: any) => c.words?.length > 0).length;
        check('Whisper word timings exist', wordCues === p.audio.subtitles.length, `${wordCues} cues with words`);
      } else {
        console.log('INFO  Whisper unavailable; script-timed subtitles were used instead.');
      }
      const newDur = Number(p?.durationSec || 0);
      check('Timeline is recalculated from narration', newDur >= 30 && newDur <= 1800, `${newDur.toFixed(1)} s`);
    }

    if (!health?.kokoro?.available) {
      check('Batch production', false, 'needs Kokoro');
    } else {
      const batch = await api('/api/batch', {
        method: 'POST',
        body: JSON.stringify({ topics: ['The Mary Celeste', 'The Lost Colony of Roanoke'], format: '9:16', durationSec: 30, voice: 'bm_george', speed: 1.0, render: false }),
      });
      const batchId = String(batch?.job?.id || '');
      check('Start batch job', Boolean(batchId) && batch?.job?.items?.length === 2, batchId);
      let job = batch?.job;
      const deadline = Date.now() + 240_000;
      while (job && job.status !== 'done' && job.status !== 'error' && Date.now() < deadline) {
        await sleep(2000);
        job = (await api(`/api/batch/${batchId}`))?.job;
      }
      for (const item of job?.items || []) if (item.projectId) cleanupProjects.push(item.projectId);
      check('Batch finishes both items', job?.status === 'done' && job.items.every((it: any) => it.status === 'done'), job?.items?.map((it: any) => it.status).join(', '));
      const first = job?.items?.[0];
      if (first?.projectId) {
        const bp = (await api(`/api/projects/${first.projectId}`))?.project;
        check('Batch item is a full project (9:16, audio, subtitles)', bp?.format === '9:16' && bp?.audio?.narration?.length === bp?.scenes?.length && bp?.audio?.subtitles?.length > 0, `${bp?.scenes?.length} scenes, ${bp?.audio?.subtitles?.length} cues`);
      } else {
        check('Batch item is a full project', false, 'first item has no projectId');
      }
    }
  }

  if (!KEEP) {
    for (const pid of [...new Set(cleanupProjects)]) {
      try {
        await api(`/api/projects/${pid}`, { method: 'DELETE' });
      } catch {
        // already deleted or still rendering
      }
    }
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    console.log(`Failed checks: ${failures.join('; ')}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('\nSMOKE TEST ERROR:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

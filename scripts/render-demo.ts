/**
 * Renders the saved demo project to MP4 through the same background render job
 * the studio UI uses (Remotion bundle + headless Chromium + FFmpeg encoding).
 *
 * Usage: npm run render:demo
 * Optional environment:
 *   DEMO_GL=auto|angle|swangle|vulkan|swiftshader   (default: auto)
 *   DEMO_CONCURRENCY=1..8                           (default: 2)
 */
import fs from 'node:fs';
import path from 'node:path';
import type { GlMode } from '../shared/types';
import { DEMO_PROJECT_ID } from '../shared/knowledge';
import { DATA_DIR, ensureDirs, loadSettings } from '../server/config';
import { startRenderJob, waitForRender } from '../server/pipeline';
import { loadProject } from '../server/store';

async function main(): Promise<void> {
  ensureDirs();
  const settings = loadSettings();
  const glValues: GlMode[] = ['auto', 'angle', 'swangle', 'vulkan', 'swiftshader'];
  const envGl = (process.env.DEMO_GL || 'auto') as GlMode;
  const gl: GlMode = glValues.includes(envGl) ? envGl : 'auto';
  const concurrency = Math.max(1, Math.min(8, Math.round(Number(process.env.DEMO_CONCURRENCY || 2))));
  const loaded = loadProject(DEMO_PROJECT_ID);
  if (!loaded) {
    console.error(`[render-demo] Demo project "${DEMO_PROJECT_ID}" was not found. Run "npm run demo" first.`);
    process.exitCode = 1;
    return;
  }
  console.log(`[render-demo] Starting render: ${loaded.project.durationSec.toFixed(1)}s, ${loaded.project.width}x${loaded.project.height}, gl=${gl}, concurrency=${concurrency}`);
  const started = Date.now();
  await startRenderJob(DEMO_PROJECT_ID, { gl, concurrency, force: true }, settings);
  // Poll the project file so progress is visible in the log while the job runs.
  const reporter = setInterval(() => {
    try {
      const p = loadProject(DEMO_PROJECT_ID)?.project;
      if (p) {
        const tail = p.render.logs[p.render.logs.length - 1] || '';
        console.log(`[render-demo] ${p.render.status} ${(p.render.progress * 100).toFixed(1)}% — ${tail}`);
      }
    } catch {
      // ignore
    }
  }, 15000);
  try {
    const finished = await waitForRender(DEMO_PROJECT_ID);
    clearInterval(reporter);
    const elapsed = ((Date.now() - started) / 1000).toFixed(1);
    if (!finished) {
      console.error('[render-demo] Project disappeared during render.');
      process.exitCode = 1;
      return;
    }
    const summary = {
      status: finished.render.status,
      progress: finished.render.progress,
      outputFile: finished.render.outputFile,
      outputUrl: finished.render.outputUrl,
      sizeBytes: finished.render.sizeBytes,
      gl: finished.render.gl,
      concurrency: finished.render.concurrency,
      elapsedSec: Number(elapsed),
      error: finished.render.error,
    };
    fs.writeFileSync(path.join(DATA_DIR, 'demo-render.json'), JSON.stringify({ ...summary, finishedAt: new Date().toISOString() }, null, 2));
    console.log('[render-demo] Result:', JSON.stringify(summary, null, 1));
    if (finished.render.status !== 'done') {
      console.error('[render-demo] Render did not complete successfully.');
      if (finished.render.logs?.length) console.error(finished.render.logs.slice(-20).join('\n'));
      process.exitCode = 1;
    }
  } finally {
    clearInterval(reporter);
  }
}

main().catch((err) => {
  console.error('[render-demo] FAILED:', err instanceof Error ? err.stack || err.message : err);
  process.exitCode = 1;
});

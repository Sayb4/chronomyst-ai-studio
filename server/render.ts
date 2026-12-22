import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import type { GlMode, Project } from '../shared/types';
import { PUBLIC_DIR, RENDER_ORIGIN, ROOT } from './config';
import { projectMediaDir } from './store';

interface RenderProgressInfo {
  progress: number;
  stage: string;
}

export interface RenderOptions {
  gl: GlMode;
  concurrency: number;
  onLog?: (line: string) => void;
  onProgress?: (info: RenderProgressInfo) => void;
  onStage?: (stage: 'bundling' | 'rendering' | 'encoding') => void;
}

export interface RenderOutput {
  file: string;
  sizeBytes: number;
  elapsedMs: number;
}

const ENTRY = path.join(ROOT, 'src', 'remotion', 'index.ts');

/**
 * On Linux machines that lack system NSS/NSPR libraries, the project can carry
 * them in .runtime-libs/root/... (see README troubleshooting). Chromium and every
 * process Remotion spawns inherit LD_LIBRARY_PATH from this server process.
 * On Windows and macOS this is a no-op.
 */
function ensureLinuxChromeLibs(): void {
  if (process.platform !== 'linux') return;
  const dir = path.join(ROOT, '.runtime-libs', 'root', 'usr', 'lib', 'x86_64-linux-gnu');
  if (!fs.existsSync(dir)) return;
  const current = process.env.LD_LIBRARY_PATH || '';
  if (!current.split(':').includes(dir)) {
    process.env.LD_LIBRARY_PATH = current ? `${dir}:${current}` : dir;
  }
}
ensureLinuxChromeLibs();

let bundlePromise: Promise<string> | null = null;

function resetBundleCache(): void {
  bundlePromise = null;
}

export async function getRemotionBundle(onLog?: (line: string) => void): Promise<string> {
  if (!bundlePromise) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
    onLog?.('Bundling the Remotion film project…');
    bundlePromise = bundle({
      entryPoint: ENTRY,
      publicDir: PUBLIC_DIR,
      onProgress: (p) => {
        if (p > 0 && p < 1) onLog?.(`Bundling ${Math.round(p * 100)}%`);
      },
    }).catch((err) => {
      bundlePromise = null;
      throw err;
    });
  }
  return bundlePromise;
}

function toChromiumOptions(gl: GlMode): { gl?: 'angle' | 'swangle' | 'vulkan' | 'swiftshader' } {
  if (gl === 'auto') return {};
  return { gl };
}

/**
 * Render the ChronoFilm composition to an H.264/AAC MP4 using Remotion.
 * GL backend and concurrency are configurable for Windows AMD GPUs (angle),
 * CPU fallback (swangle / swiftshader) and other platforms.
 */
export async function renderWithRemotion(project: Project, opts: RenderOptions): Promise<RenderOutput> {
  const started = Date.now();
  const log = opts.onLog ?? (() => undefined);
  const concurrency = Math.max(1, Math.min(16, Math.round(opts.concurrency || 2)));
  const chromiumOptions = toChromiumOptions(opts.gl);
  const inputProps: Record<string, unknown> = {
    project,
    mediaBase: `${RENDER_ORIGIN}/media`,
  };

  opts.onStage?.('bundling');
  log(`Preparing Remotion bundle (GL: ${opts.gl}, concurrency: ${concurrency})…`);
  const serveUrl = await getRemotionBundle(log);

  log('Selecting ChronoFilm composition…');
  const composition = await selectComposition({
    serveUrl,
    id: 'ChronoFilm',
    inputProps,
    chromiumOptions,
  });
  const totalFrames = composition.durationInFrames;
  const fps = composition.fps;
  log(`Composition: ${composition.width}×${composition.height}, ${fps} fps, ${totalFrames} frames (${(totalFrames / fps).toFixed(2)}s)`);

  const rendersDir = projectMediaDir(project.id, 'renders');
  const finalFile = path.join(rendersDir, 'film.mp4');
  const tmpFile = path.join(rendersDir, `film.tmp-${Date.now()}.mp4`);
  opts.onStage?.('rendering');

  let encodingAnnounced = false;
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    outputLocation: tmpFile,
    inputProps,
    chromiumOptions,
    concurrency,
    crf: 20,
    x264Preset: 'veryfast',
    imageFormat: 'jpeg',
    jpegQuality: 86,
    pixelFormat: 'yuv420p',
    audioBitrate: '192k',
    overwrite: true,
    onProgress: ({ progress, renderedFrames, stitchStage }) => {
      const p = Math.max(0, Math.min(1, progress));
      // Remotion reports stitchStage 'encoding' while it is still rendering frames,
      // so only switch to the encoding stage when frames are nearly done or muxing starts.
      if (!encodingAnnounced && p >= 0.985) {
        encodingAnnounced = true;
        opts.onStage?.('encoding');
        log('Encoding and muxing the MP4…');
      }
      opts.onProgress?.({ progress: p, stage: encodingAnnounced ? 'finishing the MP4' : `frames ${renderedFrames}/${totalFrames}` });
    },
    onBrowserLog: (browserLog) => {
      if (browserLog.type === 'error' || browserLog.type === 'warning') {
        const text = String(browserLog.text || '').slice(0, 300);
        if (text && !text.includes('Download the React DevTools')) log(`[browser:${browserLog.type}] ${text}`);
      }
    },
  });

  if (!fs.existsSync(tmpFile) || fs.statSync(tmpFile).size < 1024) {
    throw new Error('Remotion finished without producing a valid MP4 file');
  }
  fs.renameSync(tmpFile, finalFile);
  const sizeBytes = fs.statSync(finalFile).size;
  const elapsedMs = Date.now() - started;
  log(`Render complete: ${(sizeBytes / 1024 / 1024).toFixed(2)} MB in ${(elapsedMs / 1000).toFixed(1)}s`);
  return { file: finalFile, sizeBytes, elapsedMs };
}

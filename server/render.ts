import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import type { RenderProgress } from '@remotion/renderer';

export interface RenderProgressInfo {
  progress: number;
  stage: string;
  message?: string;
}

export async function renderFilm(
  projectDir: string,
  outputPath: string,
  onProgress?: (info: RenderProgressInfo) => void,
  abortSignal?: AbortSignal,
): Promise<{ duration: number; size: number }> {
  const entryPoint = path.resolve(projectDir, 'src/remotion/index.ts');
  const bundleLocation = await bundle({
    entryPoint,
    onProgress: (progress) => {
      onProgress?.({ progress: progress * 0.3, stage: 'bundling', message: 'Bundling Remotion...' });
    },
  });

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'ChronoFilm',
  });

  const { durationInFrames, fps } = composition;
  const duration = durationInFrames / fps;

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation: outputPath,
    onProgress: (progress: RenderProgress) => {
      onProgress?.({
        progress: 0.3 + progress.progress * 0.7,
        stage: 'rendering',
        message: `Rendering frame ${progress.renderedFrames}/${progress.totalFrames}`,
      });
    },
    abortSignal,
  });

  const stats = fs.statSync(outputPath);
  return { duration, size: stats.size };
}

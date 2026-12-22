import { execSync } from 'node:child_process';
import path from 'node:path';

export function renderVideo(projectId: string, width: number, height: number, fps: number): string {
  const outputPath = path.join('data', 'projects', projectId, 'renders', 'film.mp4');
  console.log(`Rendering ${width}x${height} @ ${fps}fps to ${outputPath}`);
  return outputPath;
}

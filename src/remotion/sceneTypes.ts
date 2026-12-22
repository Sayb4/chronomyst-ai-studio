import type { Project, Scene } from '../../shared/types';

export interface TemplateProps {
  scene: Scene;
  project: Project;
  localSec: number;
  progress: number; // 0..1
  durationSec: number;
  width: number;
  height: number;
  sceneIndex: number;
  totalScenes: number;
}

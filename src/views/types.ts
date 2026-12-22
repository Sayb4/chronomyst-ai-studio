import type { HealthInfo, Project } from '../../shared/types';

export type NotifyKind = 'info' | 'success' | 'error' | 'warn';
export type Notify = (message: string, kind?: NotifyKind) => void;
export type WorkspaceTab = 'overview' | 'script' | 'research' | 'storyboard' | 'characters' | 'audio' | 'render' | 'thumbnail';
export type AppView = 'dashboard' | 'workspace' | 'batch';

export interface ViewProps {
  project: Project;
  health: HealthInfo | null;
  locked: boolean;
  mutate: (updater: (project: Project) => Project) => void;
  replaceProject: (project: Project) => void;
  notify: Notify;
  refreshHealth: (force?: boolean) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

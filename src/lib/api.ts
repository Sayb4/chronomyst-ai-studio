import type {
  BatchJob,
  BatchRequest,
  CharacterDesign,
  CreateProjectRequest,
  HealthInfo,
  Project,
  ProjectSummary,
  RenderRequest,
  StudioSettings,
  ThumbnailState,
} from '../../shared/types';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the ChronoMyst local server. Make sure it is running (npm run dev or npm start).');
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error || `Request failed (HTTP ${res.status})`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const api = {
  health: (force = false) => request<HealthInfo>(`/api/health${force ? '?force=1' : ''}`),
  knowledge: () => request<{ topics: { id: string; title: string; era: string; subtitle: string; minutes: number }[] }>('/api/knowledge'),
  projects: () => request<{ projects: ProjectSummary[] }>('/api/projects'),
  project: (id: string) => request<{ project: Project; recovered: boolean }>(`/api/projects/${encodeURIComponent(id)}`),
  createProject: (body: CreateProjectRequest) =>
    request<{ project: Project; warnings: string[] }>('/api/projects', { method: 'POST', body: JSON.stringify(body) }),
  saveProject: (id: string, project: Project) =>
    request<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(project) }),
  deleteProject: (id: string) => request<{ ok: boolean }>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  duplicateProject: (id: string) => request<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST' }),
  regenerateScript: (id: string, body: { engine?: 'auto' | 'ollama' | 'builtin'; model?: string; durationSec?: number }) =>
    request<{ project: Project; warnings: string[] }>(`/api/projects/${encodeURIComponent(id)}/script/regenerate`, { method: 'POST', body: JSON.stringify(body) }),
  research: (id: string, useOllama = true) =>
    request<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}/research`, { method: 'POST', body: JSON.stringify({ useOllama }) }),
  generateAudio: (id: string, body: { voice?: string; speed?: number; useWhisper?: boolean }) =>
    request<{ project: Project; warnings: string[] }>(`/api/projects/${encodeURIComponent(id)}/audio`, { method: 'POST', body: JSON.stringify(body) }),
  alignSubtitles: (id: string) =>
    request<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}/subtitles/align`, { method: 'POST', body: '{}' }),
  render: (id: string, body: RenderRequest) =>
    request<{ project: Project; alreadyRunning?: boolean }>(`/api/projects/${encodeURIComponent(id)}/render`, { method: 'POST', body: JSON.stringify(body) }),
  saveThumbnail: (id: string, imageDataUrl: string, meta: Partial<ThumbnailState>) =>
    request<{ project: Project }>(`/api/projects/${encodeURIComponent(id)}/thumbnail`, { method: 'POST', body: JSON.stringify({ imageDataUrl, meta }) }),
  library: () => request<{ characters: CharacterDesign[] }>('/api/library/characters'),
  saveLibraryCharacter: (character: Partial<CharacterDesign> & { name: string }) =>
    request<{ character: CharacterDesign; characters: CharacterDesign[] }>('/api/library/characters', { method: 'POST', body: JSON.stringify(character) }),
  deleteLibraryCharacter: (id: string) =>
    request<{ ok: boolean; characters: CharacterDesign[] }>(`/api/library/characters/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveSettings: (settings: Partial<StudioSettings>) => request<StudioSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  batches: () => request<{ jobs: BatchJob[] }>('/api/batch'),
  batch: (id: string) => request<{ job: BatchJob }>(`/api/batch/${encodeURIComponent(id)}`),
  createBatch: (body: BatchRequest) => request<{ job: BatchJob }>('/api/batch', { method: 'POST', body: JSON.stringify(body) }),
};

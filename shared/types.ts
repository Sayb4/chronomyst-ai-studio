export interface Project {
  id: string;
  name: string;
  description: string;
  aspectRatio: '16:9' | '9:16';
  status: string;
  script: string;
  characters: Character[];
  scenes: Scene[];
  audio: AudioTrack[];
  createdAt: string;
  updatedAt: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  voice: string;
  avatar?: string;
}

export interface Scene {
  id: string;
  order: number;
  title: string;
  description: string;
  duration: number;
  imageUrl?: string;
}

export interface AudioTrack {
  id: string;
  characterId: string;
  text: string;
  filePath: string;
  duration: number;
}

export interface BatchJob {
  id: string;
  name: string;
  projectIds: string[];
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  updatedAt: string;
}

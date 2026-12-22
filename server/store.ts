import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS_DIR } from './config';

function projectFile(id: string): string {
  return path.join(PROJECTS_DIR, id, 'project.json');
}

export function loadProject(id: string): any {
  const fp = projectFile(id);
  if (!fs.existsSync(fp)) return null;
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

export function saveProject(id: string, data: any): void {
  const dir = path.join(PROJECTS_DIR, id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(projectFile(id), JSON.stringify(data, null, 2));
}

export function listProjects(): string[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs.readdirSync(PROJECTS_DIR).filter(d => fs.statSync(path.join(PROJECTS_DIR, d)).isDirectory());
}

import { checkHealth } from '../server/health';
import { listProjects, loadProject } from '../server/store';

const health = checkHealth();
console.log('Health:', health);

const projects = listProjects();
console.log('Projects:', projects);

if (projects.length > 0) {
  const proj = loadProject(projects[0]);
  console.log('First project:', proj?.name);
}

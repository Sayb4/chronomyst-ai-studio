import { loadProject } from '../server/store';
import { renderVideo } from '../server/render';

const project = loadProject('demo-library-alexandria');
if (project) {
  const output = renderVideo('demo-library-alexandria', 1920, 1080, 30);
  console.log('Render output:', output);
}

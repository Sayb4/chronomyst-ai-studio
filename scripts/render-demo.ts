import { renderVideo } from '../server/render';

const output = renderVideo('demo-library-alexandria', 1920, 1080, 30);
console.log('Rendered to:', output);

import { API_PORT, IS_PROD, ROOT, ensureDirs } from './config';
import { createApp } from './app';
import { recoverInterruptedRenders } from './pipeline';

ensureDirs();
const interrupted = recoverInterruptedRenders();
if (interrupted > 0) console.log(`[chronomyst] cleared ${interrupted} render job(s) interrupted by a restart`);
const app = createApp();
const port = API_PORT;

const server = app.listen(port, '0.0.0.0', () => {
  const mode = IS_PROD ? 'production (API + built web app)' : 'development API (Vite proxies /api and /media)';
  console.log(`[chronomyst] ${mode}`);
  console.log(`[chronomyst] listening on http://127.0.0.1:${port}`);
  console.log(`[chronomyst] data folder: ${ROOT}/data`);
});
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[chronomyst] Port ${port} is already in use. Stop the other server or set a different port.`);
  } else {
    console.error('[chronomyst] Server error:', err);
  }
  process.exit(1);
});

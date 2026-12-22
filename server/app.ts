import express from 'express';
import cors from 'cors';
import path from 'node:path';

const app = express();
app.use(cors());
app.use(express.json());

// Serve static files from data directory
app.use('/data', express.static(path.resolve(process.cwd(), 'data')));

export default app;

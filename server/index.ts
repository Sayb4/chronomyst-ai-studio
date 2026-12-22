import express from 'express';
import cors from 'cors';
import { ensureDirs } from './config';
import { checkHealth } from './health';
import app from './app';

ensureDirs();

const PORT = parseInt(process.env.PORT || '8787', 10);

app.listen(PORT, () => {
  console.log(`ChronoMyst AI Studio server running on port ${PORT}`);
  const health = checkHealth();
  console.log('Health:', JSON.stringify(health));
});

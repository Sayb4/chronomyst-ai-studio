import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { BatchItem, BatchJob, BatchRequest, Project, StudioSettings } from '../shared/types';
import { FORMATS } from '../shared/types';
import { createProject } from './pipeline';
import { ensureProjectAudio } from './pipeline';
import { startRenderJob, waitForRender } from './pipeline';
import { saveProject } from './store';
import { loadProject } from './store';
import { saveBatchJob, loadBatchJob } from './store';
import { listBatchJobs } from './store';

const MAX_BATCH = 12;

export function createBatch(body: BatchRequest, settings: StudioSettings): BatchJob {
  const topics = (body.topics ?? []).map((t) => String(t).trim()).filter(Boolean).slice(0, MAX_BATCH);
  if (topics.length < 1) throw new Error('Add at least one topic.');
  const format = body.format === '9:16' ? '9:16' : '16:9';
  const durationSec = Math.max(30, Math.min(1800, Number(body.durationSec) || 60));
  const voice = body.voice || settings.defaultVoice;
  const speed = body.speed ?? settings.defaultSpeed;
  const gl = body.gl || settings.defaultGl;
  const concurrency = body.concurrency ?? settings.defaultConcurrency;
  const render = body.render !== false;

  const now = new Date().toISOString();
  const job: BatchJob = {
    id: `batch_${Date.now().toString(36)}_${randomUUID().slice(0, 6)}`,
    createdAt: now,
    updatedAt: now,
    options: { format, durationSec, voice, speed, gl, concurrency, render },
    items: topics.map((topic, i) => ({
      id: `item_${i}`,
      topic,
      title: topic,
      status: 'queued' as const,
      progress: 0,
    })),
    status: 'queued',
  };
  saveBatchJob(job);

  // Run the batch in the background.
  void runBatch(job.id, settings).catch((err) => {
    console.error('[batch] failed:', err);
  });

  return job;
}

async function runBatch(jobId: string, settings: StudioSettings): Promise<void> {
  let job = loadBatchJob(jobId);
  if (!job) return;
  job.status = 'running';
  job.updatedAt = new Date().toISOString();
  saveBatchJob(job);

  for (let i = 0; i < job.items.length; i++) {
    const item = job.items[i];
    item.status = 'generating';
    item.progress = 0.1;
    job.updatedAt = new Date().toISOString();
    saveBatchJob(job);

    try {
      const { project } = await createProject(
        { topic: item.topic, format: job.options.format, durationSec: job.options.durationSec, engine: 'auto' },
        settings,
      );
      item.projectId = project.id;
      item.title = project.name;

      if (job.options.render || true) {
        // Generate audio.
        item.status = 'audio';
        item.progress = 0.4;
        job.updatedAt = new Date().toISOString();
        saveBatchJob(job);
        await ensureProjectAudio(project.id, { voice: job.options.voice, speed: job.options.speed, useWhisper: true, force: true }, settings);
      }

      if (job.options.render) {
        item.status = 'rendering';
        item.progress = 0.6;
        job.updatedAt = new Date().toISOString();
        saveBatchJob(job);
        await startRenderJob(project.id, { gl: job.options.gl, concurrency: job.options.concurrency, force: true }, settings);
        await waitForRender(project.id);
        const loaded = loadProject(project.id);
        if (loaded?.project.render.status === 'done') {
          item.videoUrl = loaded.project.render.outputUrl;
        }
      }

      item.status = 'done';
      item.progress = 1;
    } catch (err) {
      item.status = 'error';
      item.error = err instanceof Error ? err.message : String(err);
    }
    job.updatedAt = new Date().toISOString();
    saveBatchJob(job);
  }

  job.status = job.items.every((it) => it.status === 'done') ? 'done' : 'error';
  job.updatedAt = new Date().toISOString();
  saveBatchJob(job);
}

export function getBatch(id: string): BatchJob | null {
  return loadBatchJob(id);
}

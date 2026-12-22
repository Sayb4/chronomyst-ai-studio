import type { BatchJob } from '../shared/types';
import { loadProject } from './store';
import { writeBuiltinScript } from '../shared/knowledge';

export function createBatchJob(name: string, projectIds: string[]): BatchJob {
  return {
    id: `batch_${Date.now().toString(36)}`,
    name,
    projectIds,
    status: 'queued',
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function processBatchJob(job: BatchJob): BatchJob {
  const updated = { ...job, status: 'processing' as const, updatedAt: new Date().toISOString() };
  return updated;
}

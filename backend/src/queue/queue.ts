import { nanoid } from 'nanoid';
import { redisConnection } from './connection.js';
import { config } from '../config.js';
import type { JobStatus, StatusResponse } from '../types.js';
import { logger } from '../utils/logger.js';

// Mock implementations for BullMQ
class MockJob {
  constructor(
    public id: string,
    public data: any,
    private progressData: Record<string, any> = {},
    private completed = false,
    private failed = false
  ) {}

  async isCompleted(): Promise<boolean> {
    return this.completed;
  }

  async isFailed(): Promise<boolean> {
    return this.failed;
  }

  async updateProgress(progress: any): Promise<void> {
    this.progressData = { ...this.progressData, ...progress };
    if (progress.status === 'ready') this.completed = true;
    if (progress.status === 'failed') this.failed = true;
  }

  get progress(): Record<string, any> {
    return this.progressData;
  }
}

class MockQueue {
  private jobs: Map<string, MockJob> = new Map();
  private handlers: Map<string, Function> = new Map();

  add(name: string, data: any): Promise<MockJob> {
    const job = new MockJob(data.jobId, data);
    this.jobs.set(data.jobId, job);

    // Simulate async processing
    setTimeout(() => this.processJob(name, job), 100);
    return Promise.resolve(job);
  }

  setHandler(name: string, handler: Function): void {
    this.handlers.set(name, handler);
  }

  private async processJob(name: string, job: MockJob): Promise<void> {
    const handler = this.handlers.get(name);
    if (!handler) return;

    try {
      await handler(job);
    } catch (err) {
      job.updateProgress({ status: 'failed', error: String(err) });
    }
  }

  async getJobs(): Promise<MockJob[]> {
    return Array.from(this.jobs.values());
  }
}

const Queue = config.MOCK_MODE
  ? MockQueue
  : (await import('bullmq')).Queue;

export const videoQueue = config.MOCK_MODE
  ? (new MockQueue() as any)
  : new (Queue as any)('video-generation', {
      connection: redisConnection,
      defaultJobOptions: {
        attempts: 2,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: { age: 3600 },
        removeOnFail: { age: 7200 },
      },
    });

export async function addGenerationJob(
  url: string,
  tier: 'free' | 'pro'
): Promise<string> {
  const jobId = `job_${nanoid(12)}`;

  await videoQueue.add('generate', {
    jobId,
    url,
    tier,
    createdAt: new Date().toISOString(),
  });

  logger.info('Job queued', { jobId, url });
  return jobId;
}

export async function getJobStatus(jobId: string): Promise<StatusResponse | null> {
  const jobs = await videoQueue.getJobs();

  for (const job of jobs) {
    if (job.data.jobId === jobId) {
      const progress = job.progress as Record<string, unknown>;
      
      const isCompleted = await job.isCompleted();
      if (isCompleted) {
        return {
          jobId: job.data.jobId,
          status: 'ready',
          progress: 100,
          downloadUrl: progress?.downloadUrl as string | undefined,
          expiresAt: progress?.expiresAt as string | undefined,
        };
      }
      
      const isFailed = await job.isFailed();
      if (isFailed) {
        return {
          jobId: job.data.jobId,
          status: 'failed',
          progress: 0,
          error: (progress?.error as string) || 'Job failed',
        };
      }
      
      return {
        jobId: job.data.jobId,
        status: (progress?.status as JobStatus) || 'queued',
        progress: (progress?.percent as number) || 0,
        stage: progress?.stage as string | undefined,
        downloadUrl: progress?.downloadUrl as string | undefined,
        error: progress?.error as string | undefined,
        expiresAt: progress?.expiresAt as string | undefined,
      };
    }
  }

  return null;
}

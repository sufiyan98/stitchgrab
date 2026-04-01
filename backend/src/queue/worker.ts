import { Worker } from 'bullmq';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { redisConnection } from './connection.js';
import { videoQueue } from './queue.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { recorderService } from '../services/recorder.js';
import { encoderService } from '../services/encoder.js';
import { storageService } from '../services/storage.js';

interface JobData {
  jobId: string;
  url: string;
  tier: 'free' | 'pro';
  createdAt: string;
}

async function processJob(job: any): Promise<void> {
  const { jobId, url, tier } = job.data as JobData;

  logger.info(`[WORKER] Starting job ${jobId} for URL: ${url}`);
  logger.info(`[WORKER] Config: duration=${config.RECORD_DURATION_SECONDS}s, mock=${config.MOCK_MODE}`);

  try {
    await job.updateProgress({
      percent: 5,
      status: 'rendering',
      stage: 'Initializing browser',
    });

    logger.info(`[WORKER] Starting recording service...`);
    
    const recordResult = await recorderService.record(url, {
      duration: config.RECORD_DURATION_SECONDS,
      frameRate: config.FRAME_RATE,
      onProgress: (percent, stage) => {
        logger.info(`[WORKER] Recording progress: ${percent}% - ${stage}`);
        job.updateProgress({
          percent,
          status: 'recording',
          stage,
        });
      },
    });

    logger.info(`[WORKER] Recording complete. Video path: ${recordResult.videoPath}`);

    const outputPath = path.join(os.tmpdir(), `${jobId}.mp4`);

    await job.updateProgress({
      percent: 80,
      status: 'encoding',
      stage: 'Converting to MP4',
    });

    logger.info(`[WORKER] Starting transcoding...`);

    const watermark = tier === 'free' ? config.WATERMARK_TEXT : undefined;

    await encoderService.transcode({
      inputPath: recordResult.videoPath,
      outputPath,
      watermark,
      onProgress: (percent) => {
        job.updateProgress({
          percent: 80 + percent * 0.15,
          status: 'encoding',
          stage: 'Converting to MP4',
        });
      },
    });

    logger.info(`[WORKER] Transcoding complete. Output: ${outputPath}`);

    const videoDir = path.dirname(recordResult.videoPath);
    await encoderService.cleanup(videoDir);

    const stored = await storageService.saveVideo(jobId, outputPath);

    try {
      await fs.promises.unlink(outputPath);
    } catch {
      // Ignore cleanup errors
    }

    await job.updateProgress({
      percent: 100,
      status: 'ready',
      stage: 'Complete',
      downloadUrl: stored.downloadUrl,
      expiresAt: stored.expiresAt,
    });

    logger.info(`[WORKER] Job ${jobId} completed successfully. Download: ${stored.downloadUrl}`);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    logger.error(`[WORKER] Job ${jobId} failed:`, err);

    await job.updateProgress({
      percent: 0,
      status: 'failed',
      stage: 'Failed',
      error: errorMessage,
    });

    throw err;
  }
}

let workerInstance: Worker | null = null;

export function startWorker(): Worker | null {
  if (config.MOCK_MODE) {
    (videoQueue as any).setHandler?.('generate', processJob);
    logger.info('[WORKER] Registered with mock queue');
    return null;
  }

  const worker = new Worker('video-generation', processJob, {
    connection: redisConnection,
    concurrency: config.MAX_CONCURRENT_JOBS,
  });

  worker.on('completed', (job) => {
    logger.info(`[WORKER] Job ${job.data.jobId} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`[WORKER] Job ${job?.data?.jobId || 'unknown'} failed:`, err);
  });

  worker.on('error', (err) => {
    logger.error('[WORKER] Worker error:', err);
  });

  workerInstance = worker;
  logger.info('[WORKER] Worker started');

  return worker;
}

import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

export interface StoredFile {
  filePath: string;
  downloadUrl: string;
  expiresAt: string;
}

interface FileMetadata {
  jobId: string;
  filename: string;
  size: number;
  createdAt: string;
  expiresAt: string;
}

export class StorageService {
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.ensureStorageDir();
  }

  private ensureStorageDir(): void {
    const dir = config.STORAGE_DIR;
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created storage directory: ${dir}`);
    }
  }

  async saveVideo(jobId: string, sourcePath: string): Promise<StoredFile> {
    const filename = `${jobId}.mp4`;
    const filePath = path.join(config.STORAGE_DIR, filename);
    await fs.promises.copyFile(sourcePath, filePath);

    const stats = await fs.promises.stat(filePath);
    const expiresAt = new Date(Date.now() + config.FREE_FILE_TTL_SECONDS * 1000).toISOString();

    const metadata: FileMetadata = {
      jobId,
      filename,
      size: stats.size,
      createdAt: new Date().toISOString(),
      expiresAt,
    };

    const metadataPath = path.join(config.STORAGE_DIR, `${jobId}.json`);
    await fs.promises.writeFile(metadataPath, JSON.stringify(metadata, null, 2));

    logger.info(`Video saved for job ${jobId}: ${filePath}`);

    return {
      filePath,
      downloadUrl: `/api/download/${jobId}`,
      expiresAt,
    };
  }

  async getVideo(jobId: string): Promise<{ filePath: string; metadata: FileMetadata } | null> {
    const filePath = path.join(config.STORAGE_DIR, `${jobId}.mp4`);
    const metadataPath = path.join(config.STORAGE_DIR, `${jobId}.json`);

    if (!fs.existsSync(filePath) || !fs.existsSync(metadataPath)) {
      return null;
    }

    const metadataContent = await fs.promises.readFile(metadataPath, 'utf-8');
    const metadata: FileMetadata = JSON.parse(metadataContent);

    const expiresAtTime = new Date(metadata.expiresAt).getTime();
    if (Date.now() > expiresAtTime) {
      await this.deleteVideo(jobId);
      return null;
    }

    return { filePath, metadata };
  }

  async deleteVideo(jobId: string): Promise<void> {
    const filePath = path.join(config.STORAGE_DIR, `${jobId}.mp4`);
    const metadataPath = path.join(config.STORAGE_DIR, `${jobId}.json`);

    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
      if (fs.existsSync(metadataPath)) {
        await fs.promises.unlink(metadataPath);
      }
      logger.info(`Deleted video for job ${jobId}`);
    } catch (err) {
      logger.error(`Failed to delete video for job ${jobId}:`, err);
    }
  }

  async cleanupExpired(): Promise<number> {
    const files = await fs.promises.readdir(config.STORAGE_DIR);
    const jsonFiles = files.filter((f) => f.endsWith('.json'));
    let deletedCount = 0;

    for (const jsonFile of jsonFiles) {
      try {
        const metadataPath = path.join(config.STORAGE_DIR, jsonFile);
        const content = await fs.promises.readFile(metadataPath, 'utf-8');
        const metadata: FileMetadata = JSON.parse(content);

        const expiresAtTime = new Date(metadata.expiresAt).getTime();
        if (Date.now() > expiresAtTime) {
          await this.deleteVideo(metadata.jobId);
          deletedCount++;
        }
      } catch {
        // Skip invalid metadata files
      }
    }

    logger.info(`Cleanup completed: ${deletedCount} expired files deleted`);
    return deletedCount;
  }

  startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpired().catch((err) => {
        logger.error('Cleanup interval error:', err);
      });
    }, 10 * 60 * 1000);

    logger.info('Storage cleanup interval started (every 10 minutes)');
  }

  stopCleanupInterval(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('Storage cleanup interval stopped');
    }
  }
}

export const storageService = new StorageService();

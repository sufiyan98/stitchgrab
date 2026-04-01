import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

export interface TranscodeOptions {
  inputPath: string;
  outputPath: string;
  watermark?: string;
  onProgress?: (percent: number) => void;
}

export interface TranscodeResult {
  outputPath: string;
  fileSize: number;
  duration: number;
}

export class EncoderService {
  async transcode(options: TranscodeOptions): Promise<TranscodeResult> {
    const { inputPath, outputPath, watermark, onProgress } = options;

    const args = [
      '-y',
      '-i', inputPath,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', config.VIDEO_CRF,
      '-preset', config.VIDEO_PRESET,
      '-movflags', '+faststart',
    ];

    if (watermark) {
      // Add watermark overlay
      args.push(
        '-vf', `drawtext=text='${watermark}':fontsize=16:fontcolor=white@0.7:x=(w-text_w-20):y=(h-text_h-20):box=1:boxcolor=black@0.5:boxborderw=2`
      );
    }

    args.push(outputPath);

    return new Promise((resolve, reject) => {
      const ffmpegProcess = spawn(config.FFMPEG_PATH, args);

      let errorOutput = '';
      let durationMatch: RegExpMatchArray | null = null;

      ffmpegProcess.stderr.on('data', (data: Buffer) => {
        const str = data.toString();
        
        // Extract duration from input info
        if (!durationMatch) {
          durationMatch = str.match(/Duration: (\d+):(\d+):(\d+)/);
        }
        
        // Track progress
        const timeMatch = str.match(/time=(\d+):(\d+):(\d+)/);
        if (timeMatch && onProgress && durationMatch) {
          const hours = parseInt(timeMatch[1]);
          const minutes = parseInt(timeMatch[2]);
          const seconds = parseInt(timeMatch[3]);
          const totalSeconds = hours * 3600 + minutes * 60 + seconds;
          const totalDuration = parseInt(durationMatch[1]) * 3600 + parseInt(durationMatch[2]) * 60 + parseInt(durationMatch[3]);
          const percent = Math.min(95, (totalSeconds / totalDuration) * 100);
          onProgress(percent);
        }

        errorOutput += str;
      });

      ffmpegProcess.on('error', (err) => {
        logger.error('FFmpeg spawn error:', err);
        reject(new Error('FFmpeg not found. Please install ffmpeg.'));
      });

      ffmpegProcess.on('close', async (code) => {
        if (code === 0) {
          try {
            const stats = await fs.promises.stat(outputPath);
            resolve({
              outputPath,
              fileSize: stats.size,
              duration: Math.round(stats.size / 1000),
            });
          } catch (err) {
            reject(err);
          }
        } else {
          reject(new Error(`FFmpeg exited with code ${code}: ${errorOutput}`));
        }
      });
    });
  }

  async cleanup(videoDir: string): Promise<void> {
    try {
      await fs.promises.rm(videoDir, { recursive: true, force: true });
      logger.info(`Cleaned up video directory: ${videoDir}`);
    } catch (err) {
      logger.error(`Failed to cleanup video directory: ${videoDir}`, err);
    }
  }
}

export const encoderService = new EncoderService();

export async function verifyFfmpeg(): Promise<void> {
  try {
    const { execSync } = await import('child_process');
    const version = execSync(`${config.FFMPEG_PATH} -version`).toString().split('\n')[0].trim();
    logger.info(`FFmpeg available: ${version}`);
  } catch (err) {
    logger.error('FFmpeg not available:', err);
    throw new Error('FFmpeg is required but not installed');
  }
}

import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3001').transform(Number),
  NODE_ENV: z.string().default('development'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  MAX_CONCURRENT_JOBS: z.string().default('3').transform(Number),
  RECORD_DURATION_SECONDS: z.string().default('30').transform(Number),
  FREE_FILE_TTL_SECONDS: z.string().default('3600').transform(Number),
  STORAGE_DIR: z.string().default('./tmp/output'),
  WATERMARK_TEXT: z.string().default('StitchGrab.io'),
  RATE_LIMIT_PER_HOUR: z.string().default('5').transform(Number),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  VIEWPORT_WIDTH: z.string().default('390').transform(Number),
  VIEWPORT_HEIGHT: z.string().default('844').transform(Number),
  FRAME_RATE: z.string().default('30').transform(Number),
  VIDEO_CRF: z.string().default('23'),
  VIDEO_PRESET: z.string().default('fast'),
  MOCK_MODE: z.string().default('false').transform(v => v === 'true'),
  FFMPEG_PATH: z.string().default('ffmpeg'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten());
  process.exit(1);
}

export const config = Object.freeze(parsed.data);

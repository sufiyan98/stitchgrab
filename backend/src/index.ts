import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

dotenv.config();

import { config } from './config.js';
import { logger } from './utils/logger.js';
import { generateRouter } from './routes/generate.js';
import { statusRouter } from './routes/status.js';
import { downloadRouter } from './routes/download.js';
import { startWorker } from './queue/worker.js';
import { storageService } from './services/storage.js';
import { verifyFfmpeg } from './services/encoder.js';
import { closeRedisConnection } from './queue/connection.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ message: 'StitchGrab API running' });
});

app.use('/api/generate', generateRouter);
app.use('/api/status', statusRouter);
app.use('/api/download', downloadRouter);

app.get('/api/health', async (_req, res) => {
  try {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: 'error', timestamp: new Date().toISOString() });
  }
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

async function start() {
  try {
    // Verify ffmpeg is available
    verifyFfmpeg();

    // Start the worker
    startWorker();

    // Start storage cleanup interval
    storageService.startCleanupInterval();

    const server = app.listen(config.PORT, () => {
      logger.info(`StitchGrab API running on port ${config.PORT}`);
    });

    const shutdown = async () => {
      logger.info('Shutting down...');
      server.close(async () => {
        storageService.stopCleanupInterval();
        await closeRedisConnection();
        logger.info('Server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

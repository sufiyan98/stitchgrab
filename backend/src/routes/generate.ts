import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { config } from '../config.js';
import { stitchUrlSchema, validateStitchUrl, checkUrlReachability } from '../services/validator.js';
import { addGenerationJob } from '../queue/queue.js';
import { logger } from '../utils/logger.js';

export const generateRouter = Router();

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: config.RATE_LIMIT_PER_HOUR,
  message: { error: 'Too many requests. Please try again later.' },
});

generateRouter.use(limiter);

generateRouter.post('/', async (req, res) => {
  try {
    const parseResult = stitchUrlSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: 'Invalid request',
        details: parseResult.error.issues,
      });
    }

    const { url } = parseResult.data;

    const formatValidation = validateStitchUrl(url);
    if (!formatValidation.valid) {
      return res.status(400).json({ error: formatValidation.error });
    }

    if (!config.MOCK_MODE) {
      const reachability = await checkUrlReachability(url);
      if (!reachability.reachable) {
        return res.status(422).json({ error: reachability.error });
      }
    }

    const jobId = await addGenerationJob(url, 'free');

    logger.info(`Generation job created: ${jobId}`);

    return res.status(201).json({
      jobId,
      status: 'queued',
      estimatedTime: 45,
    });
  } catch (err) {
    logger.error('Error in generate route:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

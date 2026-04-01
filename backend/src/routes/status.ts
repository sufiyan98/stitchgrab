import { Router } from 'express';
import { getJobStatus } from '../queue/queue.js';

export const statusRouter = Router();

statusRouter.get('/:jobId', async (req, res) => {
  const { jobId } = req.params;

  const status = await getJobStatus(jobId);

  if (!status) {
    return res.status(404).json({ error: 'Job not found' });
  }

  return res.status(200).json(status);
});

import { Router } from 'express';
import path from 'path';
import fs from 'fs';
import { getJobStatus } from '../queue/queue.js';
import { config } from '../config.js';

export const downloadRouter = Router();

downloadRouter.get('/:jobId', async (req, res) => {
  const { jobId } = req.params;

  const status = await getJobStatus(jobId);

  if (!status) {
    return res.status(404).json({ error: 'Job not found' });
  }

  if (status.status !== 'ready') {
    return res.status(409).json({ error: 'Video is not ready yet' });
  }

  const filePath = path.join(config.STORAGE_DIR, `${jobId}.mp4`);

  if (!fs.existsSync(filePath)) {
    return res.status(410).json({ error: 'Download link has expired' });
  }

  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Content-Disposition', `attachment; filename="stitchgrab_${jobId}.mp4"`);

  res.download(filePath, `stitchgrab_${jobId}.mp4`);
});

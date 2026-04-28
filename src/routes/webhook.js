import express from 'express';
import { verifyClickUpSignature } from '../utils/security.js';
import { handleTaskStatusUpdate } from '../services/proposal.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

router.post('/clickup', async (req, res) => {
  if (!verifyClickUpSignature(req)) {
    logger.warn('Invalid webhook signature rejected', { ip: req.ip });
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { event, task_id, history_items } = req.body;

  // Responde 200 imediatamente para o ClickUp não retentar
  res.status(200).json({ received: true });

  if (event !== 'taskStatusUpdated') return;

  const statusChange = history_items?.find(h => h.field === 'status');
  const newStatus    = statusChange?.after?.status?.toLowerCase();

  if (newStatus !== 'propor') return;

  logger.info('Proposal trigger detected', { task_id, newStatus });

  // Fire-and-forget com tratamento de erro
  handleTaskStatusUpdate(task_id).catch(err =>
    logger.error('Proposal generation failed', { task_id, error: err.message, stack: err.stack })
  );
});

export default router;

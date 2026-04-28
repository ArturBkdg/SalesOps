import './config.js'; // valida variáveis de ambiente antes de tudo
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import webhookRouter from './routes/webhook.js';
import { logger } from './utils/logger.js';
import { config } from './config.js';

const app = express();

app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.use('/webhook', rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests' }
}));

app.use('/webhook', webhookRouter);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(config.port, () => {
  logger.info(`Proposta-bot running on port ${config.port}`, {
    env: process.env.NODE_ENV
  });
});

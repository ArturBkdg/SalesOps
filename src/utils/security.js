import crypto from 'crypto';
import { config } from '../config.js';

export function verifyClickUpSignature(req) {
  const signature = req.headers['x-signature'];
  if (!signature) return false;

  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac('sha256', config.clickup.webhookSecret)
    .update(body)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(hash)
    );
  } catch {
    return false;
  }
}

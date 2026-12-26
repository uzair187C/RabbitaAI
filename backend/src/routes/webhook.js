import { createHmac, timingSafeEqual } from 'node:crypto';
import express, { Router } from 'express';
import { logger } from '../lib/logger.js';
import { describeWhatsAppProblem, digitsOnly } from '../services/messaging/whatsapp.js';

const TAG = /\[(REQ-\d{5,8})\]\s*/i;

function safeEqual(a, b) {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
}

export const sign = (body, secret) => `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

/** Receives replies from the WhatsApp test number. Mounted only when MESSAGING_MODE=test. */
export function createWebhookRouter({ config, bookings }) {
  const router = Router();
  const testPhone = digitsOnly(config.TEST_PROVIDER_PHONE);

  router.get('/whatsapp', (req, res) => {
    const { 'hub.mode': mode, 'hub.verify_token': token, 'hub.challenge': challenge } = req.query;
    if (mode !== 'subscribe' || !safeEqual(String(token ?? ''), config.WHATSAPP_VERIFY_TOKEN)) {
      return res.sendStatus(403);
    }
    res.type('text/plain').send(String(challenge ?? ''));
  });

  // Meta signs the exact bytes it sent, so the body has to stay unparsed until it is checked.
  router.post('/whatsapp', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!safeEqual(req.get('x-hub-signature-256') ?? '', sign(body, config.WHATSAPP_APP_SECRET))) {
      logger.warn('Rejected a WhatsApp webhook with a bad signature');
      return res.sendStatus(401);
    }

    const payload = JSON.parse(body.toString('utf8'));
    const updates = (payload.entry ?? []).flatMap((entry) => entry.changes ?? []).map((change) => change.value ?? {});

    for (const { id, status, errors } of updates.flatMap((update) => update.statuses ?? [])) {
      if (status !== 'failed') continue;
      const code = errors?.[0]?.code;
      logger.warn('WhatsApp did not deliver a message', { code });
      await bookings.deliveryFailed(id, describeWhatsAppProblem(code));
    }

    for (const message of updates.flatMap((update) => update.messages ?? [])) {
      const text = message.text?.body;
      if (!text || digitsOnly(message.from) !== testPhone) continue;

      const booking = await bookings.findForReply({
        taggedId: text.match(TAG)?.[1].toUpperCase(),
        answersId: message.context?.id, // Set when the person swiped a message to answer it.
      });
      if (!booking) continue;
      await bookings.receive({
        requestId: booking.requestId,
        text: text.replace(TAG, '').trim() || text,
        externalId: message.id,
        timestamp: message.timestamp ? new Date(Number(message.timestamp) * 1000) : new Date(),
      });
    }

    // Answered last because Cloud Run may pause the server once a response is sent.
    // If Meta gets impatient and retries, the message id stops it being handled twice.
    res.sendStatus(200);
  });

  return router;
}

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { requireUser } from './middleware/auth.js';
import { handleErrors, handleNotFound } from './middleware/errors.js';
import { createLimiters } from './middleware/rateLimit.js';
import { createMeRouter } from './routes/me.js';
import { createPlacesRouter } from './routes/places.js';
import { createRequestsRouter } from './routes/requests.js';
import { createWebhookRouter } from './routes/webhook.js';

export function createApp({ config, auth, places, bookings }) {
  const app = express();
  const limiters = createLimiters();

  // Cloud Run puts one proxy in front of the server. Trusting it gives rate limits the real address.
  app.set('trust proxy', config.isProduction ? 1 : false);
  app.use(helmet());

  app.get('/api/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ ok });
  });

  // Before express.json(), because the signature check needs the raw body.
  if (config.MESSAGING_MODE === 'test') app.use('/webhook', createWebhookRouter({ config, bookings }));

  app.use('/api', cors({ origin: config.FRONTEND_URL }), limiters.api);
  app.use('/api', requireUser(auth), express.json({ limit: '50kb' }));
  app.use('/api/me', createMeRouter({ places }));
  app.use('/api/places', createPlacesRouter({ places }));
  app.use('/api/requests', createRequestsRouter({ bookings, assistantLimiter: limiters.assistant }));

  app.use(handleNotFound);
  app.use(handleErrors);
  return app;
}

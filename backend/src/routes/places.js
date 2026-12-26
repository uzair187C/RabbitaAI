import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export function createPlacesRouter({ places }) {
  const router = Router();

  router.get('/describe', async (req, res) => {
    const point = querySchema.safeParse(req.query);
    if (!point.success) throw new AppError(400, 'invalid_input', 'That location is not valid.');
    const area = await places.describe(point.data).catch((err) => {
      logger.warn('Could not name a location', { err });
      return null;
    });
    res.json({ area });
  });

  return router;
}

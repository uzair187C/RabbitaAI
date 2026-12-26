import { Router } from 'express';
import { z } from 'zod';
import { AppError, unavailable } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { validateBody } from '../middleware/validate.js';
import { User, serializeUser } from '../models/User.js';

const coordinate = (limit) => z.number().min(-limit).max(limit).nullable().default(null);

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(80),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/, 'Enter a full phone number, including the country code.'),
  bio: z.string().trim().max(300).default(''),
  preferences: z.object({
    radiusKm: z.number().int().min(1).max(50),
    priceRange: z.enum(['budget', 'mid', 'premium']),
    minRating: z.number().min(1).max(5),
    defaultArea: z.string().trim().min(2, 'Enter your area.').max(120),
    defaultLat: coordinate(90),
    defaultLng: coordinate(180),
    exactAddress: z.string().trim().min(5, 'Enter your full address.').max(250),
    timing: z.array(z.enum(['Morning', 'Afternoon', 'Evening', 'Late night'])).max(4).default([]),
    language: z.string().trim().min(2).max(40).default('English'),
  }),
});

export function createMeRouter({ places }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const { uid, email, name } = req.user;
    const user = await User.findOneAndUpdate(
      { firebaseUid: uid },
      { $set: { email }, $setOnInsert: { name: name || email?.split('@')[0] || '' } },
      { upsert: true, returnDocument: 'after' },
    );
    res.json(serializeUser(user));
  });

  router.put('/', validateBody(profileSchema), async (req, res) => {
    const { preferences, ...profile } = req.body;

    if (preferences.defaultLat === null || preferences.defaultLng === null) {
      const point = await places.locate(preferences.defaultArea).catch((err) => {
        logger.error('Could not look up an area', { err });
        throw unavailable('We could not look up your area just now. Try again in a moment.');
      });
      if (!point) {
        const message = 'We could not find that area. Try adding the city.';
        throw new AppError(400, 'invalid_input', message, { fields: { 'preferences.defaultArea': message } });
      }
      preferences.defaultLat = point.lat;
      preferences.defaultLng = point.lng;
    }

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { $set: { ...profile, email: req.user.email, preferences } },
      { upsert: true, returnDocument: 'after' },
    );
    res.json(serializeUser(user));
  });

  return router;
}

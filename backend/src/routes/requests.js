import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { serializeBooking, serializeSummary } from '../models/Booking.js';

const searchSchema = z.object({
  message: z.string().trim().min(1, 'Type what you need.').max(1000, 'Keep it under 1,000 characters.'),
  history: z
    .array(z.object({ from: z.enum(['user', 'assistant']), text: z.string().max(2000) }))
    .max(12)
    .default([]),
  location: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .nullable()
    .default(null),
});
const bookSchema = z.object({ placeId: z.string().min(1).max(300) });
const messageSchema = z.object({
  message: z.string().trim().min(1, 'Type a message first.').max(1000, 'Keep it under 1,000 characters.'),
});

export function createRequestsRouter({ bookings, assistantLimiter }) {
  const router = Router();

  router.post('/', assistantLimiter, validateBody(searchSchema), async (req, res) => {
    res.json(await bookings.search(req.user.uid, req.body));
  });

  router.get('/', async (req, res) => {
    const found = await bookings.list(req.user.uid);
    res.json(found.map(serializeSummary));
  });

  router.get('/:requestId', async (req, res) => {
    res.json(serializeBooking(await bookings.get(req.user.uid, req.params.requestId)));
  });

  router.post('/:requestId/book', validateBody(bookSchema), async (req, res) => {
    res.json(serializeBooking(await bookings.book(req.user.uid, req.params.requestId, req.body.placeId)));
  });

  router.post('/:requestId/messages', assistantLimiter, validateBody(messageSchema), async (req, res) => {
    res.json(serializeBooking(await bookings.sendMessage(req.user.uid, req.params.requestId, req.body.message)));
  });

  router.post('/:requestId/cancel', async (req, res) => {
    res.json(serializeBooking(await bookings.cancel(req.user.uid, req.params.requestId)));
  });

  router.post('/:requestId/complete', async (req, res) => {
    res.json(serializeBooking(await bookings.complete(req.user.uid, req.params.requestId)));
  });

  return router;
}

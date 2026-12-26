import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const perUser = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.user?.uid ?? ipKeyGenerator(req.ip),
    message: { error: { code: 'rate_limited', message } },
  });

export const createLimiters = () => ({
  // Every API call, counted by address because it runs before sign-in is checked.
  api: perUser(60_000, 300, 'Too many requests. Wait a minute and try again.'),
  // Calls that spend money on the AI and Maps services.
  assistant: perUser(60_000, 15, 'You are sending requests very quickly. Wait a minute and try again.'),
});

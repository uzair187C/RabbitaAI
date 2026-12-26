import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export const requireUser = (auth) => async (req, res, next) => {
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError(401, 'unauthenticated', 'Sign in to continue.');
  try {
    req.user = await auth.verify(token);
  } catch (err) {
    // The reason matters while setting up: a token from another Firebase project looks just like an expired one.
    logger.warn('Rejected a sign-in', { reason: err.message });
    throw new AppError(401, 'unauthenticated', 'Your session has expired. Sign in again.');
  }
  next();
};

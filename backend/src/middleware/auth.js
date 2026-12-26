import { AppError } from '../lib/errors.js';

export const requireUser = (auth) => async (req, res, next) => {
  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError(401, 'unauthenticated', 'Sign in to continue.');
  try {
    req.user = await auth.verify(token);
  } catch {
    throw new AppError(401, 'unauthenticated', 'Your session has expired. Sign in again.');
  }
  next();
};

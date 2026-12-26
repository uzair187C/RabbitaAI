import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export function handleNotFound(req, res) {
  res.status(404).json({ error: { code: 'not_found', message: 'No such endpoint.' } });
}

// Express recognises error handlers by their four arguments.
export function handleErrors(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    const { status, code, message, details } = err;
    return res.status(status).json({ error: { code, message, ...details } });
  }
  // Raised by Express itself, for example for malformed JSON or an oversized body.
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: { code: 'invalid_input', message: 'That request could not be read.' } });
  }

  logger.error('Unhandled request error', { err, method: req.method, path: req.path });
  res.status(500).json({ error: { code: 'internal', message: 'Something went wrong on our side. Try again.' } });
}

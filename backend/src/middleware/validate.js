import { AppError } from '../lib/errors.js';

/** Replaces req.body with the parsed value, so handlers only ever see known fields. */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) fields[issue.path.join('.') || 'body'] ??= issue.message;
    throw new AppError(400, 'invalid_input', Object.values(fields)[0], { fields });
  }
  req.body = result.data;
  next();
};

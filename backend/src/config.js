import { z } from 'zod';

// An empty line in .env ("GEMINI_API_KEY=") means "not set".
const optional = z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().optional());
const list = (fallback) =>
  optional.transform((v) =>
    (v ?? fallback)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8080),
  FRONTEND_URL: list('http://localhost:5173').transform((urls) => urls.map((url) => url.replace(/\/+$/, ''))),
  MONGODB_URI: optional,

  AUTH_MODE: z.enum(['firebase', 'local']).default('firebase'),
  FIREBASE_PROJECT_ID: optional,

  GEMINI_API_KEY: optional,
  GEMINI_MODELS: list('gemini-3.6-flash,gemini-3.5-flash-lite,gemini-flash-latest'),
  GOOGLE_MAPS_API_KEY: optional,

  MESSAGING_MODE: z.enum(['simulated', 'test']).default('simulated'),
  SIMULATED_REPLY_MS: z.coerce.number().int().min(0).default(2500),
  WHATSAPP_API_VERSION: z.string().default('v24.0'),
  WHATSAPP_PHONE_ID: optional,
  WHATSAPP_TOKEN: optional,
  WHATSAPP_VERIFY_TOKEN: optional,
  WHATSAPP_APP_SECRET: optional,
  TEST_PROVIDER_PHONE: optional,
});

/**
 * Reads and checks settings once, at startup, so that a missing value stops the
 * server with a clear message instead of failing in the middle of a booking.
 */
export function loadConfig(env = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment settings:\n${details}`);
  }

  const config = parsed.data;
  // K_SERVICE is set by Cloud Run, so a deployment counts as production even if NODE_ENV was forgotten.
  const isProduction = config.NODE_ENV === 'production' || Boolean(env.K_SERVICE);

  const required = [];
  if (config.AUTH_MODE === 'firebase') required.push('FIREBASE_PROJECT_ID');
  if (config.MESSAGING_MODE === 'test') {
    required.push(
      'WHATSAPP_PHONE_ID',
      'WHATSAPP_TOKEN',
      'WHATSAPP_VERIFY_TOKEN',
      'WHATSAPP_APP_SECRET',
      'TEST_PROVIDER_PHONE',
    );
  }
  if (isProduction) required.push('MONGODB_URI', 'GEMINI_API_KEY', 'GOOGLE_MAPS_API_KEY');

  const missing = required.filter((key) => !config[key]);
  if (isProduction && !env.FRONTEND_URL) missing.push('FRONTEND_URL');
  if (missing.length) {
    throw new Error(`Missing environment settings: ${missing.join(', ')}. See backend/.env.example.`);
  }
  if (isProduction && config.AUTH_MODE === 'local') {
    throw new Error('AUTH_MODE=local signs everyone in without a password. It cannot be used in production.');
  }
  // firebase-admin reads this one by itself, and then accepts tokens that nobody signed.
  if (isProduction && env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('FIREBASE_AUTH_EMULATOR_HOST turns off sign-in checks. It cannot be used in production.');
  }

  return Object.freeze({ ...config, isProduction });
}

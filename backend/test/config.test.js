import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig } from '../src/config.js';

const production = {
  NODE_ENV: 'production',
  FRONTEND_URL: 'https://example.com/',
  MONGODB_URI: 'mongodb://db',
  FIREBASE_PROJECT_ID: 'p',
  GEMINI_API_KEY: 'g',
  GOOGLE_MAPS_API_KEY: 'm',
};

test('accepts a complete production setup and never defaults to sending messages', () => {
  const config = loadConfig(production);
  assert.equal(config.MESSAGING_MODE, 'simulated');
  assert.deepEqual(config.FRONTEND_URL, ['https://example.com']);
});

test('names every missing setting', () => {
  assert.throws(() => loadConfig({ ...production, GEMINI_API_KEY: '', FRONTEND_URL: undefined }), /GEMINI_API_KEY, FRONTEND_URL/);
});

test('refuses the local sign-in on Cloud Run, even without NODE_ENV', () => {
  assert.throws(
    () => loadConfig({ ...production, NODE_ENV: undefined, K_SERVICE: 'backend', AUTH_MODE: 'local' }),
    /cannot be used in production/,
  );
});

test('refuses the sign-in emulator in production', () => {
  assert.throws(() => loadConfig({ ...production, FIREBASE_AUTH_EMULATOR_HOST: 'localhost:9099' }), /cannot be used in production/);
});

test('has no setting that contacts real businesses', () => {
  assert.throws(() => loadConfig({ AUTH_MODE: 'local', MESSAGING_MODE: 'live' }), /MESSAGING_MODE/);
});

test('WhatsApp test mode needs the app secret and a test number', () => {
  assert.throws(
    () => loadConfig({ AUTH_MODE: 'local', MESSAGING_MODE: 'test' }),
    /WHATSAPP_APP_SECRET, TEST_PROVIDER_PHONE/,
  );
});

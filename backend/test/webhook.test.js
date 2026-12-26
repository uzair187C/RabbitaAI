import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import request from 'supertest';
import { sign } from '../src/routes/webhook.js';
import { startApp } from './helpers.js';

const SECRET = 'app-secret';
let app;
before(async () => {
  app = await startApp({
    env: {
      MESSAGING_MODE: 'test',
      WHATSAPP_PHONE_ID: '1',
      WHATSAPP_TOKEN: 't',
      WHATSAPP_VERIFY_TOKEN: 'verify-me',
      WHATSAPP_APP_SECRET: SECRET,
      TEST_PROVIDER_PHONE: '+92 300 0000000',
    },
  });
});
beforeEach(async () => {
  await app.reset();
  await app.addUser('ayesha');
});
after(() => app.stop());

function deliver(text, { from = '923000000000', id = 'wamid.1', signature } = {}) {
  const messages = [{ id, from, timestamp: '1790000000', text: { body: text } }];
  const body = JSON.stringify({ entry: [{ changes: [{ value: { messages } }] }] });
  return request(app.server)
    .post('/webhook/whatsapp')
    .set('Content-Type', 'application/json')
    .set('X-Hub-Signature-256', signature ?? sign(body, SECRET))
    .send(body);
}
const messagesFromProvider = async (requestId) =>
  (await app.as('ayesha').get(`/api/requests/${requestId}`)).body.messages.filter((m) => m.from === 'provider');

test('accepts a signed message and removes the booking tag', async () => {
  const requestId = await app.makeBooking('ayesha');
  await deliver(`[${requestId}] What time?`).expect(200);
  assert.deepEqual((await messagesFromProvider(requestId)).map((m) => m.text), ['What time?']);
});

test('rejects a forged or unsigned message', async () => {
  const requestId = await app.makeBooking('ayesha');
  await deliver(`[${requestId}] Send me the address`, { signature: 'sha256=00' }).expect(401);
  await deliver(`[${requestId}] Send me the address`, { signature: '' }).expect(401);
  assert.equal((await messagesFromProvider(requestId)).length, 0);
});

test('ignores a signed message from any other number', async () => {
  const requestId = await app.makeBooking('ayesha');
  await deliver(`[${requestId}] What time?`, { from: '15550001111' }).expect(200);
  assert.equal((await messagesFromProvider(requestId)).length, 0);
});

test('answers the setup check only with the right token', async () => {
  const check = (token) =>
    request(app.server).get('/webhook/whatsapp').query({ 'hub.mode': 'subscribe', 'hub.verify_token': token, 'hub.challenge': '42' });
  assert.equal((await check('verify-me').expect(200)).text, '42');
  await check('wrong').expect(403);
});

import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createOfflineAgent } from '../src/services/agent/offline.js';
import { Booking } from '../src/models/Booking.js';
import { startApp } from './helpers.js';

// Tests replace single methods here; anything not replaced uses the offline agent.
const agent = {};
const offline = createOfflineAgent();
const replaceable = Object.fromEntries(
  ['understand', 'rank', 'readProviderMessage', 'compose'].map((name) => [
    name,
    (args) => (agent[name] ?? offline[name])(args),
  ]),
);

let app;
before(async () => {
  app = await startApp({ agent: replaceable });
});
beforeEach(async () => {
  for (const key of Object.keys(agent)) delete agent[key];
  await app.reset();
  await app.addUser('ayesha');
  await app.addUser('bilal');
});
after(() => app.stop());

const get = async (requestId, uid = 'ayesha') => (await app.as(uid).get(`/api/requests/${requestId}`).expect(200)).body;
const reply = (requestId, text, externalId = `id-${text}`) => app.bookings.receive({ requestId, text, externalId });

test('goes from a request to a finished booking', async () => {
  const requestId = await app.makeBooking('ayesha');
  assert.match(app.messenger.sent[0].text, /I need a plumber/);

  await reply(requestId, 'What time works for you?');
  assert.match((await get(requestId)).question, /What time/);

  const answered = await app.as('ayesha').post(`/api/requests/${requestId}/messages`, { message: '3pm today' }).expect(200);
  assert.equal(answered.body.question, null);

  await reply(requestId, 'You are booked in.');
  const confirmed = await get(requestId);
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.scheduledTime, '3pm today');

  const done = await app.as('ayesha').post(`/api/requests/${requestId}/complete`).expect(200);
  assert.equal(done.body.status, 'completed');
  assert.equal((await app.as('ayesha').get('/api/requests')).body[0].status, 'completed');
});

test('shares the address only after the business confirms', async () => {
  const requestId = await app.makeBooking('ayesha');
  const mentionsAddress = () => app.messenger.sent.some((m) => m.text.includes('House 42'));
  assert.equal(mentionsAddress(), false);
  await reply(requestId, 'You are booked in.');
  assert.equal(mentionsAddress(), true);
});

test("hides one person's bookings from another", async () => {
  const requestId = await app.makeBooking('ayesha');
  await app.as('bilal').get(`/api/requests/${requestId}`).expect(404);
  await app.as('bilal').post(`/api/requests/${requestId}/cancel`).expect(404);
  await app.as('bilal').post(`/api/requests/${requestId}/messages`, { message: 'hi' }).expect(404);
  assert.deepEqual((await app.as('bilal').get('/api/requests')).body, []);
});

test('asks for a finished profile before searching', async () => {
  await app.as('new-person').get('/api/me').expect(200);
  const { body } = await app.as('new-person').post('/api/requests', { message: 'plumber' }).expect(409);
  assert.equal(body.error.code, 'profile_incomplete');
});

test('a double click books once', async () => {
  const { body } = await app.as('ayesha').post('/api/requests', { message: 'plumber' });
  const book = () => app.as('ayesha').post(`/api/requests/${body.requestId}/book`, { placeId: body.providers[0].placeId });
  const statuses = (await Promise.all([book(), book()])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [200, 409]);
  assert.equal(app.messenger.sent.length, 1);
});

test('only books a business that was offered', async () => {
  const { body } = await app.as('ayesha').post('/api/requests', { message: 'plumber' });
  await app.as('ayesha').post(`/api/requests/${body.requestId}/book`, { placeId: 'made-up' }).expect(404);
});

test('a failed first message leaves nothing booked, and can be retried', async () => {
  const { body } = await app.as('ayesha').post('/api/requests', { message: 'plumber' });
  const book = () => app.as('ayesha').post(`/api/requests/${body.requestId}/book`, { placeId: body.providers[0].placeId });
  app.messenger.failWith = new Error('offline');
  await book().expect(503);
  assert.deepEqual((await app.as('ayesha').get('/api/requests')).body, []);
  app.messenger.failWith = null;
  await book().expect(200);
});

test('handles a repeated message once', async () => {
  const requestId = await app.makeBooking('ayesha');
  await Promise.all([reply(requestId, 'What time?', 'same'), reply(requestId, 'What time?', 'same')]);
  assert.equal((await get(requestId)).messages.filter((m) => m.from === 'provider').length, 1);
});

test('cancelling wins over a confirmation that is still being read', async () => {
  const requestId = await app.makeBooking('ayesha');
  agent.readProviderMessage = async () => {
    await app.as('ayesha').post(`/api/requests/${requestId}/cancel`).expect(200);
    return { outcome: 'confirmed', scheduledTime: '3pm' };
  };
  await reply(requestId, 'Confirmed');
  assert.equal((await get(requestId)).status, 'cancelled');
  assert.equal(app.messenger.sent.some((m) => m.text.includes('House 42')), false);
});

test('tells the business the truth about a cancellation, and closes the booking', async () => {
  const requestId = await app.makeBooking('ayesha');
  await app.as('ayesha').post(`/api/requests/${requestId}/cancel`).expect(200);
  assert.match(app.messenger.sent.at(-1).text, /customer has cancelled/);
  await app.as('ayesha').post(`/api/requests/${requestId}/cancel`).expect(409);
  await app.as('ayesha').post(`/api/requests/${requestId}/messages`, { message: 'hello?' }).expect(409);
  await app.as('ayesha').post(`/api/requests/${requestId}/complete`).expect(409);
});

test('asks the customer when the AI cannot read a reply', async () => {
  const requestId = await app.makeBooking('ayesha');
  agent.readProviderMessage = async () => {
    throw new Error('AI is down');
  };
  await reply(requestId, 'Gate code?');
  assert.match((await get(requestId)).question, /Gate code\?/);
});

test('ignores businesses the AI makes up when ranking', async () => {
  agent.rank = async ({ providers }) => [
    { placeId: 'invented', reason: 'Trust me' },
    { placeId: providers[1].placeId, reason: 'Good fit' },
    { placeId: providers[1].placeId, reason: 'Listed twice' },
  ];
  const { body } = await app.as('ayesha').post('/api/requests', { message: 'plumber' }).expect(200);
  assert.deepEqual(body.providers.map((p) => p.reason), ['Good fit']);
});

test('never shows internal error text', async () => {
  agent.understand = async () => {
    throw new Error('secret connection string');
  };
  const { body } = await app.as('ayesha').post('/api/requests', { message: 'plumber' }).expect(500);
  assert.doesNotMatch(JSON.stringify(body), /secret/);
});

test('limits how fast one person can use the assistant', async () => {
  await app.addUser('eager');
  const statuses = [];
  for (let i = 0; i < 16; i += 1) statuses.push((await app.as('eager').post('/api/requests', { message: 'hi' })).status);
  assert.deepEqual([statuses[14], statuses[15]], [200, 429]);
  await app.as('bilal').post('/api/requests', { message: 'hi' }).expect(200);
});

test('opens a booking from the previous version, without its phone number', async () => {
  await Booking.collection.insertOne({
    requestId: 'REQ-12345',
    userFirebaseUid: 'ayesha',
    status: 'received',
    originalRequest: 'Fix my AC',
    serviceQuery: 'AC repair',
    selectedProvider: { name: 'Cool Air', phone: '+15550001111', placeId: 'x' },
    conversation: [{ direction: 'outbound', message: 'Hello', sentBy: 'ai', timestamp: new Date() }],
    createdAt: new Date(),
  });
  const booking = await get('REQ-12345');
  assert.equal(booking.status, 'completed');
  assert.equal(booking.messages.length, 1);
  assert.doesNotMatch(JSON.stringify(booking), /5550001111/);
});

test('an open booking from the previous version can be cancelled but not messaged', async () => {
  await Booking.collection.insertOne({
    requestId: 'REQ-54321',
    userFirebaseUid: 'ayesha',
    status: 'pending',
    originalRequest: 'Fix my AC',
    selectedProvider: { name: 'Cool Air', phone: '+15550001111' },
    conversation: [],
  });
  await app.as('ayesha').post('/api/requests/REQ-54321/messages', { message: 'hi' }).expect(409);
  await app.as('ayesha').post('/api/requests/REQ-54321/cancel').expect(200);
  assert.equal(app.messenger.sent.length, 0);
});

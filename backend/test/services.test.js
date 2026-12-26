import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGeminiAgent } from '../src/services/agent/gemini.js';
import { createWhatsAppTestMessenger } from '../src/services/messaging/whatsapp.js';
import { createGooglePlaces } from '../src/services/places/google.js';

const user = { name: 'A', phone: '+1', bio: '', preferences: { exactAddress: 'x', defaultArea: 'y', timing: [], language: 'English' } };

function agentAnswering(...answers) {
  const models = [];
  const client = {
    models: {
      async generateContent({ model }) {
        models.push(model);
        return { text: answers.shift() };
      },
    },
  };
  return { models, agent: createGeminiAgent({ GEMINI_MODELS: ['first', 'second'] }, client) };
}

test('tries the next model when an answer is not usable', async () => {
  const { agent, models } = agentAnswering(
    '{"action":"search","queries":[]}',
    '{"action":"search","queries":["plumber"],"service":"Plumber","details":"leak"}',
  );
  const intent = await agent.understand({ message: 'leak', history: [], user });
  assert.deepEqual(intent.queries, ['plumber']);
  assert.deepEqual(models, ['first', 'second']);
});

test('accepts null for the fields that do not apply', async () => {
  const { agent, models } = agentAnswering(
    '{"action":"search","reply":null,"queries":["plumber"],"service":null,"details":null}',
    '{"action":"reply","reply":"Hello","queries":null,"service":null,"details":null}',
  );
  assert.deepEqual((await agent.understand({ message: 'leak', history: [], user })).queries, ['plumber']);
  assert.equal((await agent.understand({ message: 'hi', history: [], user })).reply, 'Hello');
  assert.deepEqual(models, ['first', 'first']);
});

test('gives a readable error when every model fails', async () => {
  const { agent } = agentAnswering('not json', '{}');
  await assert.rejects(agent.understand({ message: 'leak', history: [], user }), { status: 503, code: 'unavailable' });
});

const refusal = (status, message, details = []) =>
  Object.assign(new Error(JSON.stringify({ error: { message, details } })), { name: 'ApiError', status });

function agentFailing(...errors) {
  const models = [];
  const client = {
    models: {
      async generateContent({ model }) {
        models.push(model);
        throw errors.shift();
      },
    },
  };
  return { models, agent: createGeminiAgent({ GEMINI_MODELS: ['first', 'second'] }, client) };
}

test('says so when Google refuses the assistant key, without trying more models', async () => {
  for (const error of [
    refusal(400, 'API key not valid.', [{ reason: 'API_KEY_INVALID' }]),
    refusal(401, 'Unauthenticated'),
    refusal(403, 'Blocked'),
  ]) {
    const { agent, models } = agentFailing(error);
    await assert.rejects(agent.understand({ message: 'leak', history: [], user }), /key was refused by Google/);
    assert.deepEqual(models, ['first']);
  }
});

test('says so when the assistant has used up its limit', async () => {
  const { agent, models } = agentFailing(refusal(429, 'Quota'), refusal(429, 'Quota'));
  await assert.rejects(agent.understand({ message: 'leak', history: [], user }), /limit/);
  assert.deepEqual(models, ['first', 'second']);
});

test('an overloaded model still lets the next one answer', async () => {
  const { agent } = agentFailing(refusal(503, 'Overloaded'), refusal(400, 'Bad request'));
  await assert.rejects(agent.understand({ message: 'leak', history: [], user }), /busy right now/);
});

test('says so when Google refuses the Maps key', async () => {
  const places = createGooglePlaces('key', async () =>
    Response.json({ error: { message: 'This API is not enabled.' } }, { status: 403 }),
  );
  await assert.rejects(places.search(['a'], { lat: 31, lng: 74 }, { radiusKm: 5, minRating: 4 }), {
    status: 503,
    message: /key was refused by Google/,
  });
});

const place = (id, lat, extra = {}) => ({
  id,
  displayName: { text: id },
  location: { latitude: lat, longitude: 74 },
  rating: 4.5,
  userRatingCount: 10,
  ...extra,
});

test('drops places that are too far, closed for good or rated too low', async () => {
  const places = createGooglePlaces('key', async () =>
    Response.json({
      places: [
        place('near', 31.01),
        place('far', 32),
        place('closed', 31.01, { businessStatus: 'CLOSED_PERMANENTLY' }),
        place('poor', 31.01, { rating: 2 }),
        place('unrated', 31.02, { rating: undefined }),
      ],
    }),
  );
  const found = await places.search(['a', 'b'], { lat: 31, lng: 74 }, { radiusKm: 5, minRating: 4 });
  assert.deepEqual(found.map((p) => p.placeId), ['near', 'unrated']);
});

test('puts places that match the budget first', async () => {
  const places = createGooglePlaces('key', async () =>
    Response.json({
      places: [
        place('dear', 31.01, { rating: 4.6, priceLevel: 'PRICE_LEVEL_EXPENSIVE' }),
        place('cheap', 31.01, { priceLevel: 'PRICE_LEVEL_INEXPENSIVE' }),
      ],
    }),
  );
  const order = async (priceRange) =>
    (await places.search(['a'], { lat: 31, lng: 74 }, { radiusKm: 5, minRating: 4, priceRange })).map((p) => p.placeId);
  assert.deepEqual(await order('budget'), ['cheap', 'dear']);
  assert.deepEqual(await order('premium'), ['dear', 'cheap']);
});

test('WhatsApp test mode writes only to the test number', async () => {
  let body;
  const messenger = createWhatsAppTestMessenger({ TEST_PROVIDER_PHONE: '+92 300 0000000' }, async (_url, init) => {
    body = JSON.parse(init.body);
    return Response.json({});
  });
  await messenger.send({ requestId: 'REQ-12345678', selectedProvider: { name: 'Cool Air', phone: '+1 555 000 1111' } }, 'Hello');
  assert.equal(body.to, '923000000000');
  assert.equal(body.text.body, '[REQ-12345678] To Cool Air:\nHello');
});

test('explains the WhatsApp problems that a missing setup step causes', async () => {
  const refuseWith = (code) =>
    createWhatsAppTestMessenger({}, async () => Response.json({ error: { code } }, { status: 400 })).send(
      { requestId: 'REQ-1', selectedProvider: { name: 'Cool Air' } },
      'Hello',
    );
  await assert.rejects(refuseWith(190), /WHATSAPP_TOKEN/);
  await assert.rejects(refuseWith(131030), /recipient list/);
  await assert.rejects(refuseWith(1), /Try again/);
});

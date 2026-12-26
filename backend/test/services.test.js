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

test('gives a readable error when every model fails', async () => {
  const { agent } = agentAnswering('not json', '{}');
  await assert.rejects(agent.understand({ message: 'leak', history: [], user }), { status: 503, code: 'unavailable' });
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

test('WhatsApp test mode writes only to the test number', async () => {
  let body;
  const messenger = createWhatsAppTestMessenger({ TEST_PROVIDER_PHONE: '+92 300 0000000' }, async (_url, init) => {
    body = JSON.parse(init.body);
    return Response.json({});
  });
  await messenger.send({ requestId: 'REQ-12345678', selectedProvider: { phone: '+1 555 000 1111' } }, 'Hello');
  assert.equal(body.to, '923000000000');
  assert.equal(body.text.body, '[REQ-12345678] Hello');
});

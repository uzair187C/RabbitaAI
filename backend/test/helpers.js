import { createServer } from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { User } from '../src/models/User.js';
import { createOfflineAgent } from '../src/services/agent/offline.js';
import { createBookingService } from '../src/services/bookings.js';
import { createSamplePlaces } from '../src/services/places/sample.js';
import { createRealtime } from '../src/services/realtime.js';

export const PROFILE = {
  name: 'Ayesha Khan',
  phone: '+923001234567',
  bio: '',
  preferences: {
    radiusKm: 5,
    priceRange: 'mid',
    minRating: 4,
    defaultArea: 'Gulberg, Lahore',
    defaultLat: 31.51,
    defaultLng: 74.34,
    exactAddress: 'House 42, Street 5',
    timing: ['Morning'],
    language: 'English',
  },
};

/** Test tokens look like "token-ayesha" and sign in the user "ayesha". */
const auth = {
  async verify(token) {
    if (!token.startsWith('token-')) throw new Error('bad token');
    const uid = token.slice('token-'.length);
    return { uid, email: `${uid}@example.com`, name: uid };
  },
};

/** Records what would be sent. Replies are delivered by calling bookings.receive. */
function createFakeMessenger(mode) {
  const messenger = {
    mode,
    sent: [],
    failWith: null,
    onReply() {},
    resume() {},
    close() {},
    async send(booking, text) {
      if (messenger.failWith) throw messenger.failWith;
      messenger.sent.push({ requestId: booking.requestId, text });
      return `sent-${booking.requestId}`;
    },
  };
  return messenger;
}

/** Starts the real app on a throwaway database, with outside services replaced. */
export async function startApp({ env = {}, agent = {}, places = {}, messenger } = {}) {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('test'));

  const config = loadConfig({ NODE_ENV: 'test', AUTH_MODE: 'local', ...env });
  const deps = {
    agent: { ...createOfflineAgent(), ...agent },
    places: { ...createSamplePlaces(), ...places },
    messenger: messenger ?? createFakeMessenger(config.MESSAGING_MODE),
  };

  let app;
  const server = createServer((req, res) => app(req, res));
  const realtime = createRealtime(server, { auth, origins: config.FRONTEND_URL });
  const bookings = createBookingService({ ...deps, realtime });
  deps.messenger.onReply(bookings.receive);
  app = createApp({ config, auth, places: deps.places, bookings });
  await new Promise((resolve) => server.listen(0, resolve));

  const as = (uid) => {
    const call = (method) => (path, body) =>
      request(server)[method](path).set('Authorization', `Bearer token-${uid}`).send(body);
    return { get: call('get'), post: call('post'), put: call('put') };
  };

  return {
    ...deps,
    server,
    bookings,
    as,
    url: `http://localhost:${server.address().port}`,
    addUser: (uid) => User.create({ firebaseUid: uid, email: `${uid}@example.com`, ...PROFILE }),
    /** Searches and picks the first option, leaving a booking that waits for the business. */
    async makeBooking(uid) {
      const search = await as(uid).post('/api/requests', { message: 'I need a plumber' }).expect(200);
      const { requestId, providers } = search.body;
      await as(uid).post(`/api/requests/${requestId}/book`, { placeId: providers[0].placeId }).expect(200);
      return requestId;
    },
    async reset() {
      await mongoose.connection.dropDatabase();
      deps.messenger.sent?.splice(0);
      deps.messenger.failWith = null;
    },
    async stop() {
      deps.messenger.close();
      await realtime.close();
      await mongoose.disconnect();
      await mongo.stop();
    },
  };
}

export async function waitFor(check, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > deadline) throw new Error('Timed out waiting');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

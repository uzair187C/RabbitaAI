import 'dotenv/config';
import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { logger } from './lib/logger.js';
import { createAgent } from './services/agent/index.js';
import { createAuth } from './services/auth.js';
import { createBookingService } from './services/bookings.js';
import { createMessenger } from './services/messaging/index.js';
import { createPlaces } from './services/places/index.js';
import { createRealtime } from './services/realtime.js';

/** Without MONGODB_URI, development uses a throwaway database that empties on restart. */
async function databaseUri(config) {
  if (config.MONGODB_URI) return config.MONGODB_URI;
  const { MongoMemoryServer } = await import('mongodb-memory-server-core');
  logger.info('MONGODB_URI is not set. Starting a temporary database; its data is lost on restart.');
  const server = await MongoMemoryServer.create();
  return server.getUri('rabbitaai');
}

async function main() {
  const config = loadConfig();
  await mongoose.connect(await databaseUri(config));

  const auth = createAuth(config);
  const agent = createAgent(config);
  const places = createPlaces(config);
  const messenger = createMessenger(config);

  // Socket.IO needs the HTTP server, the app needs the bookings, and the bookings need Socket.IO.
  // The server therefore starts out pointing at an app that is created a few lines later.
  let app;
  const httpServer = createServer((req, res) => app(req, res));
  const realtime = createRealtime(httpServer, { auth, origins: config.FRONTEND_URL });
  const bookings = createBookingService({ agent, places, messenger, realtime });
  messenger.onReply(bookings.receive);
  app = createApp({ config, auth, places, bookings });

  httpServer.listen(config.PORT, () =>
    logger.info('RabbitaAI backend is listening', {
      port: config.PORT,
      auth: config.AUTH_MODE,
      assistant: agent.kind,
      places: places.kind,
      messaging: messenger.mode,
    }),
  );

  const shutDown = async (signal) => {
    logger.info('Shutting down', { signal });
    messenger.close();
    await realtime.close(); // Also closes the HTTP server.
    await mongoose.disconnect();
    process.exit(0);
  };
  process.once('SIGTERM', shutDown);
  process.once('SIGINT', shutDown);
}

main().catch((err) => {
  logger.error('The server could not start', { err });
  process.exit(1);
});

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { io } from 'socket.io-client';
import { createSimulatedMessenger } from '../src/services/messaging/simulated.js';
import { startApp, waitFor } from './helpers.js';

let app;
const sockets = [];
before(async () => {
  app = await startApp({ messenger: createSimulatedMessenger({ delayMs: 10 }) });
  await app.addUser('ayesha');
  await app.addUser('bilal');
});
after(async () => {
  for (const socket of sockets) socket.close();
  await app.stop();
});

function connect(token) {
  const socket = io(app.url, { auth: { token }, reconnection: false });
  sockets.push(socket);
  const received = [];
  socket.on('booking:changed', (booking) => received.push(booking));
  return new Promise((resolve, reject) => {
    socket.on('connect', () => resolve({ socket, received }));
    socket.on('connect_error', reject);
  });
}

test('refuses a live connection without a valid sign-in', async () => {
  await assert.rejects(connect('forged'), /unauthenticated/);
  await assert.rejects(connect(undefined), /unauthenticated/);
});

test('a simulated booking runs to confirmation, and only its owner sees updates', async () => {
  const [owner, stranger] = await Promise.all([connect('token-ayesha'), connect('token-bilal')]);
  stranger.socket.emit('join-request', 'REQ-12345'); // What the old app accepted from anyone.

  const requestId = await app.makeBooking('ayesha');
  await waitFor(() => owner.received.some((b) => b.question));
  await app.as('ayesha').post(`/api/requests/${requestId}/messages`, { message: 'Tomorrow at 10' }).expect(200);
  await waitFor(() => owner.received.some((b) => b.status === 'confirmed' && b.scheduledTime === 'Tomorrow at 10'));

  assert.equal(stranger.received.length, 0);
});

import { Server } from 'socket.io';

const roomFor = (uid) => `user:${uid}`;

/**
 * Pushes booking changes to the browser. A socket must present a valid sign-in token
 * and only ever joins its own user's room, so nobody can listen to someone else's bookings.
 */
export function createRealtime(httpServer, { auth, origins }) {
  const io = new Server(httpServer, { cors: { origin: origins } });

  io.use(async (socket, next) => {
    try {
      const { uid } = await auth.verify(socket.handshake.auth?.token ?? '');
      socket.data.uid = uid;
      next();
    } catch {
      next(new Error('unauthenticated'));
    }
  });
  io.on('connection', (socket) => socket.join(roomFor(socket.data.uid)));

  return {
    bookingChanged: (uid, booking) => io.to(roomFor(uid)).emit('booking:changed', booking),
    close: () => io.close(),
  };
}

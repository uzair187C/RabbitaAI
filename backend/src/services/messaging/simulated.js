import { currentStatus } from '../../models/Booking.js';
import { logger } from '../../lib/logger.js';

const GREETING = 'Hello, thanks for getting in touch. Yes, we can take this on. What time works best for you?';
const CONFIRMATION = 'That works for us. You are booked in, see you then.';
const ACKNOWLEDGEMENT = 'Noted, thank you.';

/** What the scripted business says next, or null when it has nothing to add. */
export function nextReply(booking) {
  const last = booking.conversation.at(-1);
  if (!last || last.direction !== 'outbound') return null;

  const status = currentStatus(booking);
  if (status === 'pending') {
    const answered = booking.conversation.some((m) => m.direction === 'inbound');
    return answered ? CONFIRMATION : GREETING;
  }
  // After confirmation, answer only what the customer wrote. Replying to our own
  // automatic messages could go back and forth forever.
  if (status === 'confirmed' && last.sentBy === 'user') return ACKNOWLEDGEMENT;
  return null;
}

export function createSimulatedMessenger({ delayMs }) {
  const timers = new Map();
  let deliver = null;

  /** Queues the next scripted reply. Safe to call again, for instance after a restart. */
  function resume(booking) {
    const text = nextReply(booking);
    if (!text || timers.has(booking.requestId)) return;

    // The id depends only on the position in the conversation, so two servers
    // resuming the same booking cannot both add the reply.
    const externalId = `sim-${booking.requestId}-${booking.conversation.length}`;
    const timer = setTimeout(async () => {
      timers.delete(booking.requestId);
      try {
        await deliver({ requestId: booking.requestId, text, externalId });
      } catch (err) {
        logger.error('Simulated reply failed', { err, requestId: booking.requestId });
      }
    }, delayMs);
    timer.unref();
    timers.set(booking.requestId, timer);
  }

  return {
    mode: 'simulated',
    onReply: (handler) => (deliver = handler),
    send: async () => {},
    resume,
    close() {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    },
  };
}

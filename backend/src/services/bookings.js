import { randomInt } from 'node:crypto';
import { ACTIVE, Booking, serializeBooking, serializeProvider } from '../models/Booking.js';
import { User, isProfileComplete } from '../models/User.js';
import { AppError, conflict, notFound, unavailable } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

const AFTER = { returnDocument: 'after' };
const WIDEST_SEARCH_KM = 30;

const newRequestId = () => `REQ-${randomInt(10_000_000, 100_000_000)}`;
const outbound = (message, sentBy, externalId) => ({
  direction: 'outbound',
  message,
  sentBy,
  externalId,
  timestamp: new Date(),
});

const openingMessage = (booking, { preferences }) =>
  [
    `Hello, I'm booking on behalf of a customer through RabbitaAI.`,
    `They need: ${booking.context || booking.originalRequest}`,
    preferences.timing?.length && `Times that usually suit them: ${preferences.timing.join(', ').toLowerCase()}.`,
    preferences.priceRange === 'budget' && `They want to keep the cost low, so please mention your price.`,
    `Are you available?`,
  ]
    .filter(Boolean)
    .join('\n');

const customerDetails = (user) =>
  [
    `Thank you, that's confirmed. Here are the customer's details:`,
    `Name: ${user.name}`,
    `Phone: ${user.phone}`,
    `Address: ${user.preferences.exactAddress}`,
    user.bio && `Good to know: ${user.bio}`,
  ]
    .filter(Boolean)
    .join('\n');

/** Says so when the search had to go past what the customer asked for in settings, or returns null. */
function explainStretch(providers, { radiusKm, minRating }) {
  const farther = providers.some((p) => p.distanceKm > radiusKm);
  const lower = providers.some((p) => p.rating !== null && p.rating < minRating);
  if (!farther && !lower) return null;
  const wanted = [farther && `within ${radiusKm} km`, lower && `rated ${minRating.toFixed(1)} or higher`].filter(Boolean);
  return `Too little turned up ${wanted.join(' and ')}, so this goes a bit beyond your settings.`;
}

export function createBookingService({ agent, places, messenger, realtime }) {
  const publish = (booking) => {
    realtime.bookingChanged(booking.userFirebaseUid, serializeBooking(booking));
    return booking;
  };

  async function findOwned(uid, requestId) {
    const booking = await Booking.findOne({ requestId, userFirebaseUid: uid });
    if (!booking) throw notFound('We could not find that booking.');
    return booking;
  }

  async function findUser(uid) {
    const user = await User.findOne({ firebaseUid: uid });
    if (!user) throw notFound('We could not find your profile.');
    return user;
  }

  /**
   * Sends a message, then records it. Bookings keep the way of messaging they were made with,
   * so changing the server's setting never sends an old booking somewhere new.
   */
  async function sendAndRecord(booking, text, sentBy, changes = {}) {
    if (booking.messagingMode !== messenger.mode) {
      throw conflict('This booking was made with an earlier setup and can no longer send messages.');
    }
    const externalId = await messenger.send(booking, text);
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id },
      { $push: { conversation: outbound(text, sentBy, externalId) }, $set: changes },
      AFTER,
    );
    messenger.resume(updated);
    return updated;
  }

  /** Keeps to the customer's settings first. If nothing turns up it looks further, and only then lowers the rating. */
  async function findProviders(queries, origin, { radiusKm, minRating, priceRange }) {
    const wider = Math.max(radiusKm, WIDEST_SEARCH_KM);
    const attempts = [
      { radiusKm, minRating },
      { radiusKm: wider, minRating },
      { radiusKm: wider, minRating: Math.max(minRating - 1, 1) },
    ];
    for (const attempt of attempts) {
      const found = await places.search(queries, origin, { ...attempt, priceRange });
      if (found.length) return found;
    }
    return [];
  }

  /** Uses the AI only for order and wording. Every fact about a business comes from Maps. */
  async function rankProviders(message, intent, user, found) {
    const byId = new Map(found.map((p) => [p.placeId, p]));
    try {
      const ranked = await agent.rank({ message, intent, user, providers: found });
      return ranked.flatMap(({ placeId, reason }) => {
        const provider = byId.get(placeId);
        byId.delete(placeId);
        return provider ? [{ ...provider, reason }] : [];
      });
    } catch (err) {
      logger.warn('Ranking failed, using the default order', { reason: err.message });
      return found.slice(0, 3).map((p) => ({ ...p, reason: p.summary ?? '' }));
    }
  }

  return {
    async search(uid, { message, history, location }) {
      const user = await findUser(uid);
      if (!isProfileComplete(user)) {
        throw new AppError(409, 'profile_incomplete', 'Finish your profile first, so we know where to search.');
      }

      const intent = await agent.understand({ message, history, user });
      if (intent.action === 'reply') return { type: 'reply', text: intent.reply };

      const { defaultLat: lat, defaultLng: lng } = user.preferences;
      let found;
      try {
        found = await findProviders(intent.queries, location ?? { lat, lng }, user.preferences);
      } catch (err) {
        logger.error('Places search unavailable', { err });
        if (err instanceof AppError) throw err;
        throw unavailable('We could not search for businesses just now. Try again in a moment.');
      }

      const service = intent.service || intent.queries[0];
      const providers = found.length ? await rankProviders(message, intent, user, found) : [];
      if (!providers.length) {
        return {
          type: 'reply',
          text: `Nothing suitable for "${service}" turned up nearby. Try describing it another way, or widen your search distance in settings.`,
        };
      }

      const booking = await Booking.create({
        requestId: newRequestId(),
        userFirebaseUid: uid,
        messagingMode: messenger.mode,
        originalRequest: message,
        serviceQuery: service,
        context: intent.details || message,
        providers,
      });
      return {
        type: 'options',
        text: intent.reply || `Here is who I found for "${service}".`,
        requestId: booking.requestId,
        service,
        note: explainStretch(providers, user.preferences),
        source: places.kind,
        messagingMode: messenger.mode,
        providers: providers.map(serializeProvider),
      };
    },

    list: (uid) =>
      Booking.find({ userFirebaseUid: uid, 'selectedProvider.name': { $exists: true } })
        .sort({ createdAt: -1 })
        .limit(100)
        .select('-conversation -providers'),

    async get(uid, requestId) {
      const booking = await findOwned(uid, requestId);
      if (booking.messagingMode === messenger.mode) messenger.resume(booking);
      return booking;
    },

    async book(uid, requestId, placeId) {
      const [booking, user] = await Promise.all([findOwned(uid, requestId), findUser(uid)]);
      const provider = booking.providers.find((p) => p.placeId === placeId);
      if (!provider) throw notFound('That business is not one of the options for this request.');

      // Claiming the booking and checking its status in one step means a double click books once.
      const claimed = await Booking.findOneAndUpdate(
        { _id: booking._id, status: 'awaiting_selection' },
        { $set: { status: 'pending', selectedProvider: provider.toObject() } },
        AFTER,
      );
      if (!claimed) throw conflict('You have already booked from this search.');

      try {
        return publish(await sendAndRecord(claimed, openingMessage(claimed, user), 'ai'));
      } catch (err) {
        await Booking.updateOne(
          { _id: booking._id, status: 'pending' },
          { $set: { status: 'awaiting_selection' }, $unset: { selectedProvider: 1 } },
        );
        if (err instanceof AppError) throw err;
        logger.error('Opening message failed', { err, requestId });
        throw unavailable('We could not send your request. Nothing was booked. Try again in a moment.');
      }
    },

    async sendMessage(uid, requestId, message) {
      const [booking, user] = await Promise.all([findOwned(uid, requestId), findUser(uid)]);
      if (!ACTIVE.includes(booking.status)) throw conflict('This booking is closed, so messages can no longer be sent.');

      const text = await agent.compose({ message, booking, user }).catch(() => message);
      try {
        return publish(await sendAndRecord(booking, text, 'user', { requiresUserInput: false, userPrompt: null }));
      } catch (err) {
        if (err instanceof AppError) throw err;
        logger.error('Customer message failed', { err, requestId });
        throw unavailable('Your message was not sent. Try again in a moment.');
      }
    },

    async cancel(uid, requestId) {
      await findOwned(uid, requestId);
      const cancelled = await Booking.findOneAndUpdate(
        { requestId, userFirebaseUid: uid, status: { $nin: ['cancelled', 'failed', 'completed', 'received'] } },
        { $set: { status: 'cancelled', requiresUserInput: false, userPrompt: null } },
        AFTER,
      );
      if (!cancelled) throw conflict('This booking is already closed.');

      // The customer's decision stands even if telling the business fails.
      const updated = await sendAndRecord(
        cancelled,
        'The customer has cancelled this request. Sorry for the trouble, and thank you for your time.',
        'system',
      ).catch((err) => {
        logger.warn('Cancellation message not sent', { reason: err.message, requestId });
        return cancelled;
      });
      return publish(updated);
    },

    async complete(uid, requestId) {
      await findOwned(uid, requestId);
      const completed = await Booking.findOneAndUpdate(
        { requestId, userFirebaseUid: uid, status: 'confirmed' },
        { $set: { status: 'completed', requiresUserInput: false, userPrompt: null } },
        AFTER,
      );
      if (!completed) throw conflict('Only a confirmed booking can be marked as done.');
      return publish(completed);
    },

    /** Finds the open test booking a WhatsApp message belongs to: by its tag, the message it answers, or else the latest. */
    async findForReply({ taggedId, answersId }) {
      const open = { status: { $in: ACTIVE }, messagingMode: 'test' };
      if (taggedId) return Booking.findOne({ ...open, requestId: taggedId });
      if (answersId) return Booking.findOne({ ...open, 'conversation.externalId': answersId });
      return Booking.findOne(open).sort({ updatedAt: -1 });
    },

    /** WhatsApp accepts some messages first and reports later that they did not arrive. */
    async deliveryFailed(externalId, explanation) {
      const updated = await Booking.findOneAndUpdate(
        { 'conversation.externalId': externalId, status: { $in: ACTIVE } },
        { $set: { requiresUserInput: true, userPrompt: `Our last message did not arrive. ${explanation}` } },
        AFTER,
      );
      if (updated) publish(updated);
    },

    async receive({ requestId, text, externalId, timestamp = new Date() }) {
      // Skips the message if it was already recorded, or if the booking has closed.
      const booking = await Booking.findOneAndUpdate(
        { requestId, status: { $in: ACTIVE }, 'conversation.externalId': { $ne: externalId } },
        { $push: { conversation: { direction: 'inbound', message: text, sentBy: 'provider', externalId, timestamp } } },
        AFTER,
      );
      if (!booking) return;
      publish(booking);

      const user = await findUser(booking.userFirebaseUid);
      const askCustomer = (question) => ({ outcome: 'ask_customer', question });
      const reading = await agent
        .readProviderMessage({ booking, user })
        .catch(() => askCustomer(`${booking.selectedProvider.name} wrote: "${text}" How would you like to reply?`));

      if (reading.outcome === 'ask_customer') {
        const updated = await Booking.findOneAndUpdate(
          { _id: booking._id, status: { $in: ACTIVE } },
          { $set: { requiresUserInput: true, userPrompt: reading.question } },
          AFTER,
        );
        if (updated) publish(updated);
        return;
      }

      let reply = null;
      if (reading.outcome === 'confirmed') {
        // The status check matters: the customer may have cancelled while the AI was reading.
        const confirmed = await Booking.findOneAndUpdate(
          { _id: booking._id, status: 'pending' },
          {
            $set: {
              status: 'confirmed',
              requiresUserInput: false,
              userPrompt: null,
              receipt: { generatedAt: new Date(), scheduledTime: reading.scheduledTime ?? 'As agreed in the messages' },
            },
          },
          AFTER,
        );
        if (!confirmed) return;
        publish(confirmed);
        reply = customerDetails(user);
      } else if (reading.outcome === 'reply') {
        reply = reading.reply;
      }
      if (!reply) return;

      const stillOpen = await Booking.findOne({ _id: booking._id, status: { $in: ACTIVE } });
      if (!stillOpen) return;
      try {
        publish(await sendAndRecord(stillOpen, reply, 'ai'));
      } catch (err) {
        logger.error('Automatic reply failed', { err, requestId });
        const updated = await Booking.findOneAndUpdate(
          { _id: booking._id },
          {
            $set: {
              requiresUserInput: true,
              userPrompt: 'Our last message to the business could not be sent. Write to them here to continue.',
            },
          },
          AFTER,
        );
        publish(updated);
      }
    },
  };
}

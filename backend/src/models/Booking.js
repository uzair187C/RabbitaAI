import mongoose from 'mongoose';

export const ACTIVE = ['pending', 'confirmed'];

// Statuses written by earlier versions of the app, and what they mean now.
const LEGACY_STATUS = {
  searching: 'pending',
  booking: 'pending',
  accepted: 'pending',
  in_progress: 'pending',
  received: 'completed',
  failed: 'cancelled',
};
const STATUSES = ['awaiting_selection', ...ACTIVE, 'completed', 'cancelled', ...Object.keys(LEGACY_STATUS)];

const messageSchema = new mongoose.Schema({
  direction: { type: String, enum: ['outbound', 'inbound'], required: true },
  message: { type: String, required: true },
  // 'user' marks something the customer asked us to say; 'ai' and 'system' are ours.
  sentBy: { type: String, enum: ['ai', 'user', 'system', 'provider'], default: 'ai' },
  // The id WhatsApp or the simulation gave the message.
  externalId: String,
  timestamp: { type: Date, default: Date.now },
});

const providerFields = {
  placeId: String,
  name: String,
  address: String,
  rating: Number,
  ratingCount: Number,
  distanceKm: Number,
  isOpen: Boolean,
  priceLevel: String,
  reason: String,
};

const bookingSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    userFirebaseUid: { type: String, required: true, index: true },
    status: { type: String, enum: STATUSES, default: 'awaiting_selection' },
    // How messages for this booking travel. Fixed when the booking is made, and missing on
    // bookings from earlier versions, which can no longer send anything.
    messagingMode: { type: String, enum: ['simulated', 'test'] },

    originalRequest: { type: String, required: true },
    serviceQuery: String,
    context: String,
    providers: [new mongoose.Schema(providerFields, { _id: false })],
    selectedProvider: providerFields,

    conversation: [messageSchema],
    requiresUserInput: { type: Boolean, default: false },
    userPrompt: { type: String, default: null },

    receipt: {
      generatedAt: Date,
      scheduledTime: String,
    },
  },
  // The collection keeps the name it had when the model was called Request.
  { timestamps: true, collection: 'requests' },
);

export const Booking = mongoose.model('Booking', bookingSchema);

export const currentStatus = (booking) => LEGACY_STATUS[booking.status] ?? booking.status;

export function serializeProvider(p) {
  return {
    placeId: p.placeId,
    name: p.name,
    address: p.address ?? '',
    rating: p.rating ?? null,
    ratingCount: p.ratingCount ?? 0,
    distanceKm: p.distanceKm ?? null,
    isOpen: p.isOpen ?? null,
    priceLevel: p.priceLevel ?? null,
    reason: p.reason ?? '',
  };
}

export function serializeSummary(booking) {
  return {
    requestId: booking.requestId,
    status: currentStatus(booking),
    service: booking.serviceQuery || booking.originalRequest,
    originalRequest: booking.originalRequest,
    providerName: booking.selectedProvider?.name ?? null,
    scheduledTime: booking.receipt?.scheduledTime ?? null,
    needsReply: Boolean(booking.requiresUserInput),
    createdAt: booking.createdAt,
  };
}

export function serializeBooking(booking) {
  return {
    ...serializeSummary(booking),
    provider: booking.selectedProvider?.name ? serializeProvider(booking.selectedProvider) : null,
    question: booking.requiresUserInput ? booking.userPrompt : null,
    confirmedAt: booking.receipt?.generatedAt ?? null,
    messagingMode: booking.messagingMode ?? null,
    messages: booking.conversation.map((m) => ({
      id: String(m._id),
      from: m.direction === 'inbound' ? 'provider' : 'assistant',
      text: m.message,
      sentAt: m.timestamp,
    })),
  };
}

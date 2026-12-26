import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { unavailable } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { COMPOSE, RANK, READ_PROVIDER, UNDERSTAND } from './prompts.js';

const TIMEOUT_MS = 20_000;

const text = z.string().trim();
const nullableText = text.nullish().transform((v) => v || null);

const understandSchema = z
  .object({
    action: z.enum(['search', 'reply']),
    reply: text.default(''),
    queries: z.array(text.min(1)).default([]),
    service: text.default(''),
    details: text.default(''),
  })
  .refine((v) => (v.action === 'search' ? v.queries.length > 0 : v.reply.length > 0));

const rankSchema = z.array(z.object({ placeId: text, reason: text }));

export const providerOutcomeSchema = z
  .object({
    outcome: z.enum(['confirmed', 'reply', 'ask_customer', 'none']),
    reply: nullableText,
    question: nullableText,
    scheduledTime: nullableText,
  })
  .refine((v) => v.outcome !== 'reply' || v.reply)
  .refine((v) => v.outcome !== 'ask_customer' || v.question);

const composeSchema = z.object({ message: text.min(1) });

const conversationOf = (booking) =>
  booking.conversation.slice(-12).map((m) => ({
    from: m.direction === 'inbound' ? 'business' : 'us',
    text: m.message,
  }));

const customerOf = (user) => ({
  name: user.name,
  phone: user.phone,
  address: user.preferences.exactAddress,
  area: user.preferences.defaultArea,
  usualAvailability: user.preferences.timing,
  notes: user.bio,
  language: user.preferences.language,
});

const bookingOf = (booking) => ({
  service: booking.serviceQuery,
  request: booking.context || booking.originalRequest,
  business: booking.selectedProvider?.name,
});

export function createGeminiAgent(config, client = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY })) {
  /** Asks each model in turn until one returns JSON that matches the schema. */
  async function ask(systemInstruction, input, schema) {
    for (const model of config.GEMINI_MODELS) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: JSON.stringify(input),
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            abortSignal: AbortSignal.timeout(TIMEOUT_MS),
          },
        });
        return schema.parse(JSON.parse(response.text));
      } catch (err) {
        logger.warn('AI model did not give a usable answer', { model, reason: err.name });
      }
    }
    throw unavailable('The assistant is busy right now. Try again in a moment.');
  }

  return {
    kind: 'gemini',

    async understand({ message, history, user }) {
      const result = await ask(
        UNDERSTAND,
        {
          latestMessage: message,
          earlierMessages: history,
          area: user.preferences.defaultArea,
          language: user.preferences.language,
        },
        understandSchema,
      );
      return { ...result, queries: result.queries.slice(0, 3) };
    },

    rank: ({ message, intent, user, providers }) =>
      ask(
        RANK,
        {
          request: message,
          details: intent.details,
          budget: user.preferences.priceRange,
          language: user.preferences.language,
          businesses: providers,
        },
        rankSchema,
      ),

    readProviderMessage: ({ booking, user }) =>
      ask(
        READ_PROVIDER,
        { booking: bookingOf(booking), conversation: conversationOf(booking), customer: customerOf(user) },
        providerOutcomeSchema,
      ),

    async compose({ message, booking, user }) {
      const result = await ask(
        COMPOSE,
        {
          customerNote: message,
          booking: bookingOf(booking),
          conversation: conversationOf(booking),
          customer: customerOf(user),
        },
        composeSchema,
      );
      return result.message;
    },
  };
}

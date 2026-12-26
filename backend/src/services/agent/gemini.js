import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { z } from 'zod';
import { unavailable } from '../../lib/errors.js';
import { parseJson, readGoogleError } from '../../lib/googleErrors.js';
import { logger } from '../../lib/logger.js';
import { COMPOSE, RANK, READ_PROVIDER, UNDERSTAND } from './prompts.js';

const TIMEOUT_MS = 20_000;

const text = z.string().trim();
const nullableText = text.nullish().transform((v) => v || null);

// Models often write null for a field that does not apply, so null means the same as leaving it out.
const optionalText = text.nullish().transform((v) => v ?? '');

const understandSchema = z
  .object({
    action: z.enum(['search', 'reply']),
    reply: optionalText,
    queries: z
      .array(text)
      .nullish()
      .transform((v) => (v ?? []).filter(Boolean)),
    service: optionalText,
    details: optionalText,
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
    let limitReached = false;
    for (const model of config.GEMINI_MODELS) {
      const startedAt = Date.now();
      try {
        const response = await client.models.generateContent({
          model,
          contents: JSON.stringify(input),
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            // These are short tasks and someone is waiting, so long reasoning is not worth the time.
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(TIMEOUT_MS),
          },
        });
        return schema.parse(JSON.parse(response.text));
      } catch (err) {
        if (err.name !== 'ApiError') {
          logger.warn('AI model did not give a usable answer', { model, reason: err.name, ms: Date.now() - startedAt });
          continue;
        }
        const problem = readGoogleError(err.status, parseJson(err.message));
        logger.warn('Gemini refused a request', { model, status: problem.status, reason: problem.reason, ms: Date.now() - startedAt });
        if (problem.keyRefused) {
          throw unavailable('The assistant cannot answer, because its Gemini key was refused by Google. It needs a new key.');
        }
        limitReached ||= problem.limitReached;
      }
    }
    if (limitReached) throw unavailable('The assistant has reached its Google limit for now. Try again later.');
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

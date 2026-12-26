import { unavailable } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';

const TIMEOUT_MS = 10_000;
export const digitsOnly = (phone) => String(phone ?? '').replace(/\D/g, '');

/** What to do about the errors that setting up a test number runs into. The codes are Meta's. */
const PROBLEMS = {
  190: 'WhatsApp no longer accepts our access token. Put a new one in WHATSAPP_TOKEN.',
  131030: 'WhatsApp does not know the test phone yet. Add it to the recipient list under API Setup in Meta.',
  131047: 'WhatsApp only delivers for 24 hours after the test phone last wrote. Send any message from it, then try again.',
};
export const describeWhatsAppProblem = (code) => PROBLEMS[code] ?? 'WhatsApp could not deliver the message. Try again in a moment.';

/** Sends every message to the one test number, saying which booking and business it is meant for. */
export function createWhatsAppTestMessenger(config, fetchFn = fetch) {
  const url = `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_ID}/messages`;
  const to = digitsOnly(config.TEST_PROVIDER_PHONE);

  return {
    mode: 'test',
    onReply() {}, // Replies arrive through the webhook.
    resume() {},
    close() {},
    /** Returns WhatsApp's id for the message, which replies and delivery reports refer to. */
    async send(booking, text) {
      const response = await fetchFn(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: `[${booking.requestId}] To ${booking.selectedProvider.name}:\n${text}` },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        const code = body?.error?.code;
        logger.warn('WhatsApp refused a message', { status: response.status, code });
        throw unavailable(describeWhatsAppProblem(code));
      }
      return body?.messages?.[0]?.id;
    },
  };
}

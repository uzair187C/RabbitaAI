const TIMEOUT_MS = 10_000;
export const digitsOnly = (phone) => String(phone ?? '').replace(/\D/g, '');

/** Sends every message to the one test number, tagged with the booking it belongs to. */
export function createWhatsAppTestMessenger(config, fetchFn = fetch) {
  const url = `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_ID}/messages`;
  const to = digitsOnly(config.TEST_PROVIDER_PHONE);

  return {
    mode: 'test',
    onReply() {}, // Replies arrive through the webhook.
    resume() {},
    close() {},
    async send(booking, text) {
      const response = await fetchFn(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: `[${booking.requestId}] ${text}` },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(`WhatsApp refused the message (status ${response.status}, code ${body?.error?.code ?? 'unknown'})`);
      }
    },
  };
}

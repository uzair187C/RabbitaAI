// A small rule-based stand-in for the AI, so the app runs on a new machine without any keys.
// It is never used in production: config.js requires GEMINI_API_KEY there.

const SERVICES = [
  ['Plumber', /plumb|pipe|leak|sink|toilet|tap\b|drain/i],
  ['Electrician', /electric|wiring|socket|fuse|power cut/i],
  ['AC repair', /\bac\b|air.?con|cooling/i],
  ['Cleaner', /clean|maid|housekeep/i],
  ['Barber', /hair|barber|salon|beard/i],
  ['Pizza', /pizza/i],
  ['Burgers', /burger|zinger/i],
  ['Restaurant', /food|dinner|lunch|biryani|karahi|restaurant/i],
  ['Mechanic', /mechanic|\bcar\b|puncture|tyre|tire/i],
  ['Pharmacy', /pharmac|medicine/i],
  ['Grocery store', /grocer|milk|bread|biscuit/i],
];

export function createOfflineAgent() {
  return {
    kind: 'offline',

    async understand({ message }) {
      const match = SERVICES.find(([, pattern]) => pattern.test(message));
      if (!match) {
        return {
          action: 'reply',
          reply: 'Tell me what you need and I will look for someone nearby. For example, a plumber for a leaking sink.',
          queries: [],
          service: '',
          details: '',
        };
      }
      const [service] = match;
      return { action: 'search', reply: '', queries: [service], service, details: message };
    },

    async rank({ providers }) {
      return providers.slice(0, 4).map((p) => ({ placeId: p.placeId, reason: p.summary ?? 'A good match nearby.' }));
    },

    async readProviderMessage({ booking }) {
      const last = booking.conversation.at(-1)?.message ?? '';
      const question = last.match(/[^.!?]*\?/)?.[0].trim();
      if (question) {
        return {
          outcome: 'ask_customer',
          reply: null,
          question: `${booking.selectedProvider.name} asks: ${question}`,
          scheduledTime: null,
        };
      }
      if (/booked|confirm/i.test(last)) {
        const answer = booking.conversation.findLast((m) => m.sentBy === 'user');
        return { outcome: 'confirmed', reply: null, question: null, scheduledTime: answer?.message ?? null };
      }
      return { outcome: 'none', reply: null, question: null, scheduledTime: null };
    },

    async compose({ message }) {
      return message;
    },
  };
}

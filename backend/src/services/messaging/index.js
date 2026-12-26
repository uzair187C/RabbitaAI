import { createSimulatedMessenger } from './simulated.js';
import { createWhatsAppTestMessenger } from './whatsapp.js';

/**
 * There are two ways a message can travel, and neither reaches a real business:
 *   simulated  a scripted business replies inside the app
 *   test       WhatsApp messages go to TEST_PROVIDER_PHONE, whichever business was picked
 * Contacting real businesses would need a third messenger. None exists on purpose.
 */
export function createMessenger(config) {
  return config.MESSAGING_MODE === 'test'
    ? createWhatsAppTestMessenger(config)
    : createSimulatedMessenger({ delayMs: config.SIMULATED_REPLY_MS });
}

import { createGeminiAgent } from './gemini.js';
import { createOfflineAgent } from './offline.js';

export const createAgent = (config) => (config.GEMINI_API_KEY ? createGeminiAgent(config) : createOfflineAgent());

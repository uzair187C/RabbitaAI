// Asks Google for something tiny to see whether a key works. Used by deploy.sh.
// Usage: KEY=... node scripts/check-key.mjs gemini|maps
// Exit code: 0 works, 2 refused by Google, 1 could not tell. The key is never printed.
import { setTimeout as sleep } from 'node:timers/promises';
import { readGoogleError } from '../backend/src/lib/googleErrors.js';
import { UNDERSTAND } from '../backend/src/services/agent/prompts.js';

const { KEY } = process.env;
// The same order as GEMINI_MODELS in backend/src/config.js. One that answers is enough.
const MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];

const post = async (url, body, headers = {}) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  return response.ok ? null : readGoogleError(response.status, await response.json().catch(() => null));
};

/** Asks the same kind of question the app asks, and says how each model did. */
async function gemini() {
  let problem;
  for (const model of MODELS) {
    const startedAt = Date.now();
    try {
      problem = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        systemInstruction: { parts: [{ text: UNDERSTAND }] },
        contents: [{ role: 'user', parts: [{ text: '{"latestMessage":"my kitchen tap is leaking","language":"English"}' }] }],
        generationConfig: { responseMimeType: 'application/json', thinkingConfig: { thinkingLevel: 'LOW' } },
      });
    } catch (error) {
      problem = { reason: `no answer (${error.name})` };
    }
    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`  ${model}: ${problem ? problem.reason : 'answered'} after ${seconds} s`);
    if (!problem || problem.keyRefused) return problem;
  }
  return problem;
}

async function maps() {
  const search = await post(
    'https://places.googleapis.com/v1/places:searchText',
    { textQuery: 'plumber in Lahore', pageSize: 1 },
    { 'X-Goog-FieldMask': 'places.id' },
  );
  if (search) return { ...search, reason: `Places API (New): ${search.reason}` };

  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.search = new URLSearchParams({ address: 'Lahore', key: KEY });
  const { status, error_message: message = '' } = await (await fetch(url, { signal: AbortSignal.timeout(20_000) })).json();
  if (status === 'OK') return null;
  return { reason: `Geocoding API: ${status} ${message}`.trim(), keyRefused: status === 'REQUEST_DENIED' };
}

const check = { gemini, maps }[process.argv[2]];
try {
  let problem = await check();
  // A brand new key can take a minute before Google accepts it.
  for (let i = 0; i < 4 && problem?.status === 401 && process.env.IS_NEW; i++) {
    console.log('Waiting for Google to switch the new key on...');
    await sleep(15_000);
    problem = await check();
  }
  if (!problem) {
    console.log('It works.');
  } else {
    console.log(`Google said: ${problem.reason}`);
    process.exitCode = problem.keyRefused ? 2 : 1;
  }
} catch (error) {
  console.log(`Google did not answer (${error.name}).`);
  process.exitCode = 1;
}

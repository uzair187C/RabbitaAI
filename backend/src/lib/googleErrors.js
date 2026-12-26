/** Reads what Google says about a refused request. Its messages name the problem, never the key. */
export function readGoogleError(status, body) {
  const { message = '', details = [] } = body?.error ?? {};
  const reason = details.find((d) => d.reason)?.reason;
  return {
    status,
    reason: [reason, message].filter(Boolean).join(': ').slice(0, 300),
    // An invalid key is a 400. A blocked, leaked or restricted one is a 401 or 403.
    keyRefused: status === 401 || status === 403 || reason === 'API_KEY_INVALID',
    limitReached: status === 429,
  };
}

export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

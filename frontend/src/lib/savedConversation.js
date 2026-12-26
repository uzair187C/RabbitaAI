const PREFIX = 'rabbitaai.conversation.'
const HOUR = 60 * 60 * 1000
const KEEP_FOR = 7 * 24 * HOUR

/** Stored for each person separately, so two people can share a computer. */
export function saveConversation(uid, entries, now = Date.now()) {
  try {
    if (entries.length) localStorage.setItem(PREFIX + uid, JSON.stringify({ savedAt: now, entries }))
    else localStorage.removeItem(PREFIX + uid)
  } catch {
    // Storage can be full or turned off. The conversation still works, it is only not there next time.
  }
}

/** Brings back a choice that is still open. Once booked, the home page shows the booking instead. */
export function loadConversation(uid, now = Date.now()) {
  try {
    const { savedAt, entries } = JSON.parse(localStorage.getItem(PREFIX + uid)) ?? {}
    if (!Array.isArray(entries) || now - savedAt > KEEP_FOR) return []
    if (entries.findLast((e) => e.kind === 'options')?.bookedPlaceId) return []
    if (now - savedAt < HOUR) return entries
    // "Open now" was true when it was saved, which says nothing about now.
    return entries.map((e) => (e.providers ? { ...e, providers: e.providers.map((p) => ({ ...p, isOpen: null })) } : e))
  } catch {
    return []
  }
}

export function forgetConversations() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key)
  } catch {
    // Nothing was stored.
  }
}

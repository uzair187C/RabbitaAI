import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { loadConversation, saveConversation } from '../lib/savedConversation'
import { ConversationContext } from './conversation'
import { useSession } from './session'

const HISTORY_LENGTH = 8

const entry = (fields) => ({ id: crypto.randomUUID(), ...fields })

/** Sits above the pages, so the conversation is still there after a look at another page, or on the next visit. */
export function ConversationProvider({ children }) {
  const { uid } = useSession()
  const [entries, setEntries] = useState(() => loadConversation(uid))
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    saveConversation(uid, entries)
  }, [uid, entries])

  const send = useCallback(
    async (message, location) => {
      // Trying again replaces the failed attempt instead of repeating the message.
      const last = entries.at(-1)
      const isRetry = last?.kind === 'error' && last.retry === message
      const earlier = isRetry ? entries.slice(0, -2) : entries.filter((e) => e.kind !== 'error')

      const history = earlier
        .slice(-HISTORY_LENGTH)
        .map((e) => ({
          from: e.from,
          text: e.providers ? `${e.text} Options shown: ${e.providers.map((p) => p.name).join(', ')}` : e.text,
        }))

      setEntries([...earlier, entry({ from: 'user', text: message })])
      setIsSearching(true)
      try {
        const { type, ...result } = await api.search({ message, history, location })
        setEntries((prev) => [...prev, entry({ from: 'assistant', kind: type, ...result })])
      } catch (error) {
        setEntries((prev) => [...prev, entry({ from: 'assistant', kind: 'error', text: error.message, retry: message })])
      } finally {
        setIsSearching(false)
      }
    },
    [entries],
  )

  const markBooked = useCallback(
    (requestId, placeId) =>
      setEntries((prev) => prev.map((e) => (e.requestId === requestId ? { ...e, bookedPlaceId: placeId } : e))),
    [],
  )
  const clear = useCallback(() => setEntries([]), [])

  const value = useMemo(
    () => ({ entries, isSearching, send, markBooked, clear }),
    [entries, isSearching, send, markBooked, clear],
  )
  return <ConversationContext value={value}>{children}</ConversationContext>
}

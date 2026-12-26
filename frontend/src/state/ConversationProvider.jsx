import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { ConversationContext } from './conversation'

const STORAGE_KEY = 'rabbitaai.conversation'
const HISTORY_LENGTH = 8

function restore() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

const entry = (fields) => ({ id: crypto.randomUUID(), ...fields })

/** Sits above the pages, so the conversation is still there after a look at another page. */
export function ConversationProvider({ children }) {
  const [entries, setEntries] = useState(restore)
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  }, [entries])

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

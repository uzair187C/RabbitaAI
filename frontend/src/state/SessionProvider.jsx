import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { auth } from '../lib/auth'
import { forgetConversations } from '../lib/savedConversation'
import { SessionContext } from './session'

export function SessionProvider({ children }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState({ status: 'loading', uid: null })

  useEffect(
    () =>
      auth.subscribe((user) => {
        // One person's data must never be on screen for the next one.
        if (!user) {
          queryClient.clear()
          forgetConversations()
        }
        setSession({ status: user ? 'signed-in' : 'signed-out', uid: user?.uid ?? null })
      }),
    [queryClient],
  )

  const value = useMemo(() => ({ ...session, signIn: auth.signIn, signOut: auth.signOut }), [session])
  return <SessionContext value={value}>{children}</SessionContext>
}

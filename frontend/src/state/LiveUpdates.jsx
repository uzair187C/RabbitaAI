import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { io } from 'socket.io-client'
import { BACKEND_URL } from '../lib/api'
import { auth } from '../lib/auth'
import { storeBooking } from './queries'

/** Keeps bookings current while someone is signed in. Shows nothing. */
export function LiveUpdates() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const socket = io(BACKEND_URL || undefined, {
      // Called on every reconnect, so a long session never uses an expired token.
      auth: (send) => auth.getToken().then((token) => send({ token })),
    })
    socket.on('booking:changed', (booking) => storeBooking(queryClient, booking))
    return () => socket.disconnect()
  }, [queryClient])

  return null
}

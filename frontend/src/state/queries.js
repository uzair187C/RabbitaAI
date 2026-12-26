import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { isOpen } from '../lib/bookings'

const keys = {
  profile: ['profile'],
  bookings: ['bookings'],
  booking: (id) => ['booking', id],
}
// Live updates arrive over a socket. This slower check covers a dropped connection.
const FALLBACK_POLL_MS = 10_000

export function storeBooking(queryClient, booking) {
  queryClient.setQueryData(keys.booking(booking.requestId), booking)
  queryClient.invalidateQueries({ queryKey: keys.bookings })
}

export const useProfile = () => useQuery({ queryKey: keys.profile, queryFn: api.getProfile, staleTime: Infinity })

export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.saveProfile,
    onSuccess: (profile) => queryClient.setQueryData(keys.profile, profile),
  })
}

export const useBookings = () => useQuery({ queryKey: keys.bookings, queryFn: api.listBookings })

export const useBooking = (id) =>
  useQuery({
    queryKey: keys.booking(id),
    queryFn: () => api.getBooking(id),
    refetchInterval: (query) => (isOpen(query.state.data?.status) ? FALLBACK_POLL_MS : false),
  })

/** For every action that answers with the updated booking. */
export function useBookingAction(action) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: action, onSuccess: (booking) => storeBooking(queryClient, booking) })
}

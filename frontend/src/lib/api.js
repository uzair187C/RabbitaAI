import { auth } from './auth'

// In development Vite forwards /api and /socket.io to the backend, so the address is empty.
export const BACKEND_URL = import.meta.env.DEV ? '' : (import.meta.env.VITE_BACKEND_URL ?? '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, { status, code, fields } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields ?? {}
  }
}

async function request(method, path, body) {
  const token = await auth.getToken()
  let response
  try {
    response = await fetch(`${BACKEND_URL}/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError('We could not reach RabbitaAI. Check your connection and try again.', { code: 'offline' })
  }

  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const error = data?.error
    throw new ApiError(error?.message ?? 'Something went wrong. Try again in a moment.', {
      status: response.status,
      code: error?.code,
      fields: error?.fields,
    })
  }
  return data
}

export const api = {
  getProfile: () => request('GET', '/me'),
  saveProfile: (profile) => request('PUT', '/me', profile),
  describePlace: ({ lat, lng }) => request('GET', `/places/describe?lat=${lat}&lng=${lng}`),
  search: (input) => request('POST', '/requests', input),
  listBookings: () => request('GET', '/requests'),
  getBooking: (id) => request('GET', `/requests/${encodeURIComponent(id)}`),
  book: (id, placeId) => request('POST', `/requests/${id}/book`, { placeId }),
  sendMessage: (id, message) => request('POST', `/requests/${id}/messages`, { message }),
  cancel: (id) => request('POST', `/requests/${id}/cancel`),
  complete: (id) => request('POST', `/requests/${id}/complete`),
}

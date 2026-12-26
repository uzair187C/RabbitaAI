// Matches AUTH_MODE=local on the backend, which refuses to start with it in production.
const KEY = 'rabbitaai.local-session'

export function createLocalAuth() {
  const listeners = new Set()
  const current = () => (localStorage.getItem(KEY) ? { uid: 'local-user' } : null)
  const notify = () => listeners.forEach((listener) => listener(current()))

  return {
    subscribe(callback) {
      listeners.add(callback)
      callback(current())
      return () => listeners.delete(callback)
    },
    async signIn() {
      localStorage.setItem(KEY, 'yes')
      notify()
    },
    async signOut() {
      localStorage.removeItem(KEY)
      notify()
    },
    getToken: async () => 'local-development',
  }
}

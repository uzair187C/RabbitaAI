import { createFirebaseAuth } from './auth.firebase'
import { createLocalAuth } from './auth.local'

/**
 * Both versions offer the same four functions:
 *   subscribe(callback)  calls back with { uid } or null, now and on every change
 *   signIn(), signOut(), getToken()
 */
export const isLocalAuth = import.meta.env.VITE_AUTH_MODE === 'local'
export const auth = isLocalAuth ? createLocalAuth() : createFirebaseAuth()

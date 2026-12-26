import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'

const NOT_SET_UP = 'Google sign-in is not set up on this site yet.'
const MESSAGES = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/network-request-failed': 'We could not reach Google. Check your connection and try again.',
  'auth/operation-not-supported-in-this-environment':
    'Google sign-in does not work inside this app. Open the page in Chrome or Safari and try again.',
  'auth/web-storage-unsupported': 'Your browser blocks the storage that sign-in needs. Allow cookies for this site and try again.',
  'auth/user-disabled': 'This account has been turned off.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  // These four mean that a setting in the Firebase console is missing. docs/setup.md explains each of them.
  'auth/unauthorized-domain': 'Google sign-in is not allowed on this web address yet.',
  'auth/operation-not-allowed': NOT_SET_UP,
  'auth/configuration-not-found': NOT_SET_UP,
  'auth/invalid-api-key': NOT_SET_UP,
}
const CLOSED_BY_PERSON = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export function signInProblem(error) {
  // Google words this code in several ways, all starting the same.
  if (error.code?.startsWith('auth/api-key-not-valid')) return NOT_SET_UP
  return MESSAGES[error.code] ?? 'Google sign-in did not work. Try again in a moment.'
}

/** Keeps the site readable when the settings are missing, instead of showing an empty page. */
const notSetUp = {
  subscribe(callback) {
    callback(null)
    return () => {}
  },
  async signIn() {
    throw new Error(NOT_SET_UP)
  },
  signOut: async () => {},
  getToken: async () => '',
}

export function createFirebaseAuth(env = import.meta.env) {
  const apiKey = env.VITE_FIREBASE_API_KEY
  const projectId = env.VITE_FIREBASE_PROJECT_ID
  if (!apiKey || !projectId) {
    console.error('Google sign-in needs VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID. See docs/setup.md.')
    return notSetUp
  }

  const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`
  const firebaseAuth = getAuth(initializeApp({ apiKey, projectId, authDomain }))
  firebaseAuth.useDeviceLanguage()
  if (env.DEV && env.VITE_FIREBASE_AUTH_EMULATOR) connectAuthEmulator(firebaseAuth, env.VITE_FIREBASE_AUTH_EMULATOR)

  // Always offers the list of accounts. Otherwise signing out and in again returns to the same one.
  const google = new GoogleAuthProvider()
  google.setCustomParameters({ prompt: 'select_account' })

  return {
    subscribe: (callback) => onAuthStateChanged(firebaseAuth, (user) => callback(user && { uid: user.uid })),
    async signIn() {
      try {
        await signInWithPopup(firebaseAuth, google)
      } catch (error) {
        if (CLOSED_BY_PERSON.includes(error.code)) return
        console.error('Google sign-in failed', error.code)
        throw new Error(signInProblem(error), { cause: error })
      }
    },
    signOut: () => signOut(firebaseAuth),
    getToken: async () => (await firebaseAuth.currentUser?.getIdToken()) ?? '',
  }
}

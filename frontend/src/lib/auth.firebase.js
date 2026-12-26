import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'

const MESSAGES = {
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/network-request-failed': 'We could not reach Google. Check your connection and try again.',
  'auth/unauthorized-domain': 'Sign-in is not set up for this web address yet.',
}
const CLOSED_BY_PERSON = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export function createFirebaseAuth() {
  const env = import.meta.env
  if (!env.VITE_FIREBASE_API_KEY) {
    throw new Error('Firebase settings are missing. Copy frontend/.env.example to frontend/.env and fill them in.')
  }

  const firebaseAuth = getAuth(
    initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    }),
  )

  return {
    subscribe: (callback) => onAuthStateChanged(firebaseAuth, (user) => callback(user && { uid: user.uid })),
    async signIn() {
      try {
        await signInWithPopup(firebaseAuth, new GoogleAuthProvider())
      } catch (error) {
        if (CLOSED_BY_PERSON.includes(error.code)) return
        throw new Error(MESSAGES[error.code] ?? 'Google sign-in did not work. Try again in a moment.', { cause: error })
      }
    },
    signOut: () => signOut(firebaseAuth),
    getToken: async () => (await firebaseAuth.currentUser?.getIdToken()) ?? '',
  }
}

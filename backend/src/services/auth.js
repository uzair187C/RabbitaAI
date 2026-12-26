import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

/** Everyone who presents this token is the same made-up person. Development only. */
export const LOCAL_TOKEN = 'local-development';

export function createAuth(config) {
  if (config.AUTH_MODE === 'local') {
    return {
      async verify(token) {
        if (token !== LOCAL_TOKEN) throw new Error('Unknown local token');
        return { uid: 'local-user', email: 'you@example.com', name: 'Local User' };
      },
    };
  }

  // Checking a sign-in needs only Google's public keys and the project ID, so there is no secret to keep.
  const firebaseAuth = getAuth(initializeApp({ projectId: config.FIREBASE_PROJECT_ID }));
  return {
    async verify(token) {
      const { uid, email, name } = await firebaseAuth.verifyIdToken(token);
      return { uid, email, name };
    },
  };
}

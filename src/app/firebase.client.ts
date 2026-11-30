import { type FirebaseApp, type FirebaseOptions, initializeApp } from 'firebase/app';
import { type Auth, getAuth } from 'firebase/auth';
import { type Firestore, getFirestore, initializeFirestore, persistentLocalCache } from 'firebase/firestore';

import { environment } from '../environments/environment';

export function isFirebaseConfigured(): boolean {
  const config = environment.firebase;
  return config.apiKey !== 'DOPLNTE' && config.projectId !== 'DOPLNTE' && config.appId !== 'DOPLNTE';
}

const firebaseConfig: FirebaseOptions | null = isFirebaseConfigured() ? environment.firebase : null;
const firebaseApp: FirebaseApp | null = firebaseConfig ? initializeApp(firebaseConfig) : null;

export const firebaseAuth: Auth | null = firebaseApp ? getAuth(firebaseApp) : null;
export const firestore: Firestore | null = firebaseApp ? createFirestore(firebaseApp) : null;

function createFirestore(app: FirebaseApp): Firestore {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache() });
  } catch (error) {
    console.warn('Firestore will run without a persistent cache.', error);
    return getFirestore(app);
  }
}

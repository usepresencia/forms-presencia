import 'server-only';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getEnv } from '@/config/env.server';

function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const env = getEnv();
  // O SDK lê FIRESTORE_EMULATOR_HOST sozinho; no emulador basta o projectId.
  if (env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  return initializeApp({
    credential: cert({
      projectId: env.FIREBASE_PROJECT_ID,
      clientEmail: env.FIREBASE_CLIENT_EMAIL,
      privateKey: env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

export function getFormsFirestore(): Firestore {
  return getFirestore(app());
}

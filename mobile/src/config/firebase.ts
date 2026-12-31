import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  connectAuthEmulator,
  getAuth,
  initializeAuth,
  Persistence,
} from 'firebase/auth';
import {
  Firestore,
  connectFirestoreEmulator,
  getFirestore,
} from 'firebase/firestore';
import {
  FirebaseStorage,
  connectStorageEmulator,
  getStorage,
} from 'firebase/storage';
import {
  Functions,
  connectFunctionsEmulator,
  getFunctions,
} from 'firebase/functions';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const useFirebaseEmulators =
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true';

export const isFirebaseConfigured = Boolean(
  (firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('YOUR_')) ||
    useFirebaseEmulators
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;

function resolveReactNativePersistence(): Persistence | undefined {
  if (Platform.OS === 'web') return undefined;
  try {
    // Firebase v11 exposes getReactNativePersistence via the RN entry point.
    // Using a guarded lookup ensures TypeScript & Jest remain happy across platforms.
    const authModule = require('firebase/auth') as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
    };
    if (typeof authModule.getReactNativePersistence === 'function') {
      return authModule.getReactNativePersistence(AsyncStorage);
    }
  } catch {
    // Fallback to default Auth persistence
  }
  return undefined;
}

export function getFirebaseServices() {
  if (!isFirebaseConfigured) {
    return null;
  }

  if (!appInstance) {
    const resolvedConfig = useFirebaseEmulators
      ? {
          apiKey: firebaseConfig.apiKey || 'demo-api-key',
          authDomain: firebaseConfig.authDomain || 'demo-lumina-ai.firebaseapp.com',
          projectId: firebaseConfig.projectId || 'demo-lumina-ai',
          storageBucket: firebaseConfig.storageBucket || 'demo-lumina-ai.appspot.com',
          messagingSenderId: firebaseConfig.messagingSenderId || '000000000000',
          appId: firebaseConfig.appId || '1:000000000000:web:demo',
        }
      : firebaseConfig;

    appInstance = getApps().length > 0 ? getApp() : initializeApp(resolvedConfig);

    if (Platform.OS === 'web') {
      authInstance = getAuth(appInstance);
    } else {
      try {
        const persistence = resolveReactNativePersistence();
        authInstance = persistence
          ? initializeAuth(appInstance, { persistence })
          : getAuth(appInstance);
      } catch {
        authInstance = getAuth(appInstance);
      }
    }

    dbInstance = getFirestore(appInstance);
    storageInstance = getStorage(appInstance);
    functionsInstance = getFunctions(appInstance, 'us-central1');

    if (useFirebaseEmulators && !emulatorsConnected) {
      const host = process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost';
      connectAuthEmulator(authInstance, `http://${host}:9099`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(dbInstance, host, 8080);
      connectStorageEmulator(storageInstance, host, 9199);
      connectFunctionsEmulator(functionsInstance, host, 5001);
      emulatorsConnected = true;
    }
  }

  return {
    app: appInstance!,
    auth: authInstance!,
    db: dbInstance!,
    storage: storageInstance!,
    functions: functionsInstance!,
  };
}

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices } from '@/config/firebase';
import { UserProfile } from '@/types/domain';
import { createDemoProfile, demoStore } from './demoStore';

export interface AuthSession {
  uid: string;
  email: string;
  displayName: string;
  isDemo: boolean;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthSession> {
  const services = getFirebaseServices();
  if (!services) {
    const demoProfile = createDemoProfile(email.split('@')[0], email.trim());
    await demoStore.saveProfile(demoProfile);
    return {
      uid: demoProfile.uid,
      email: demoProfile.email,
      displayName: demoProfile.displayName,
      isDemo: true,
    };
  }

  const cred = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  await ensureUserProfile(cred.user);
  return {
    uid: cred.user.uid,
    email: cred.user.email ?? email.trim(),
    displayName: cred.user.displayName ?? email.split('@')[0],
    isDemo: false,
  };
}

export async function registerWithEmail(
  displayName: string,
  email: string,
  password: string
): Promise<AuthSession> {
  const services = getFirebaseServices();
  if (!services) {
    const demoProfile = createDemoProfile(displayName.trim(), email.trim());
    await demoStore.saveProfile(demoProfile);
    return {
      uid: demoProfile.uid,
      email: demoProfile.email,
      displayName: demoProfile.displayName,
      isDemo: true,
    };
  }

  const cred = await createUserWithEmailAndPassword(services.auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: displayName.trim() });
  await ensureUserProfile(cred.user, displayName.trim());

  return {
    uid: cred.user.uid,
    email: cred.user.email ?? email.trim(),
    displayName: displayName.trim(),
    isDemo: false,
  };
}

export async function enterDemoMode(): Promise<AuthSession> {
  const existing = await demoStore.getProfile();
  const profile = existing ?? createDemoProfile();
  await demoStore.saveProfile(profile);
  return {
    uid: profile.uid,
    email: profile.email,
    displayName: profile.displayName,
    isDemo: true,
  };
}

export async function signOutSession(isDemo: boolean): Promise<void> {
  if (isDemo) {
    await demoStore.saveProfile(null);
    return;
  }
  const services = getFirebaseServices();
  if (services) {
    await firebaseSignOut(services.auth);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await sendPasswordResetEmail(services.auth, email.trim());
}

export async function ensureUserProfile(user: User, displayName?: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  try {
    const initFn = httpsCallable<{ displayName?: string }, { profile: UserProfile }>(
      services.functions,
      'initializeUserProfile'
    );
    await initFn({ displayName: displayName ?? user.displayName ?? undefined });
  } catch {
    // Fallback direct profile creation if Cloud Functions are not yet deployed
    const userRef = doc(services.db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const now = Date.now();
      const fallbackProfile: UserProfile = {
        uid: user.uid,
        email: user.email ?? '',
        displayName: displayName ?? user.displayName ?? 'Creator',
        plan: 'free',
        aiCreditsRemaining: 50,
        aiCreditsMonthlyLimit: 50,
        totalProjects: 0,
        totalExports: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(userRef, fallbackProfile);
    }
  }
}

export function subscribeFirebaseAuth(
  onUser: (user: User | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};
  return onAuthStateChanged(services.auth, onUser);
}

export function subscribeUserProfile(
  uid: string,
  isDemo: boolean,
  onProfile: (profile: UserProfile | null) => void
): () => void {
  if (isDemo) {
    demoStore.getProfile().then(onProfile);
    return demoStore.subscribeProfile(() => {
      demoStore.getProfile().then(onProfile);
    });
  }

  const services = getFirebaseServices();
  if (!services) return () => {};

  return onSnapshot(doc(services.db, 'users', uid), (snap) => {
    onProfile(snap.exists() ? (snap.data() as UserProfile) : null);
  });
}

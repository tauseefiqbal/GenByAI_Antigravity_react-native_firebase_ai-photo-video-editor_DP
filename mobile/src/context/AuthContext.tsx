import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured } from '@/config/firebase';
import {
  AuthSession,
  enterDemoMode,
  registerWithEmail,
  signInWithEmail,
  signOutSession,
  subscribeFirebaseAuth,
  subscribeUserProfile,
} from '@/services/authService';
import { demoStore } from '@/services/demoStore';
import { UserProfile } from '@/types/domain';

interface AuthContextValue {
  session: AuthSession | null;
  profile: UserProfile | null;
  initializing: boolean;
  isFirebaseConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (displayName: string, email: string, password: string) => Promise<void>;
  startDemo: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    if (!isFirebaseConfigured) {
      demoStore.getProfile().then((savedDemo) => {
        if (!active) return;
        if (savedDemo) {
          setSession({
            uid: savedDemo.uid,
            email: savedDemo.email,
            displayName: savedDemo.displayName,
            isDemo: true,
          });
          setProfile(savedDemo);
        }
        setInitializing(false);
      });
      return () => {
        active = false;
      };
    }

    const unsubscribe = subscribeFirebaseAuth((firebaseUser) => {
      if (!active) return;
      if (firebaseUser) {
        setSession({
          uid: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Creator',
          isDemo: false,
        });
      } else {
        setSession((prev) => (prev?.isDemo ? prev : null));
      }
      setInitializing(false);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      return;
    }
    return subscribeUserProfile(session.uid, session.isDemo, (nextProfile) => {
      setProfile(nextProfile);
    });
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      initializing,
      isFirebaseConfigured,
      signIn: async (email, password) => {
        const next = await signInWithEmail(email, password);
        setSession(next);
      },
      register: async (displayName, email, password) => {
        const next = await registerWithEmail(displayName, email, password);
        setSession(next);
      },
      startDemo: async () => {
        const next = await enterDemoMode();
        setSession(next);
      },
      signOut: async () => {
        if (!session) return;
        await signOutSession(session.isDemo);
        setSession(null);
        setProfile(null);
      },
    }),
    [session, profile, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

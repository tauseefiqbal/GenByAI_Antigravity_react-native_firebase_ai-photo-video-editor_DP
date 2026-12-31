import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { db } from '../services/firebaseAdmin';
import { initUserProfileRequestSchema } from '../schemas/validation';
import { buildDefaultUserProfile } from '../services/quotaService';
import { UserProfile } from '../types';

/**
 * Idempotent user profile bootstrap callable after registration or sign-in.
 */
export const initializeUserProfile = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const parsed = initUserProfileRequestSchema.safeParse(request.data ?? {});
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid profile initialization payload.');
  }

  const uid = request.auth.uid;
  const email = request.auth.token.email ?? `${uid}@creator.local`;
  const userRef = db.collection('users').doc(uid);

  const profile = await db.runTransaction(async (tx) => {
    const existing = await tx.get(userRef);
    if (existing.exists) {
      return existing.data() as UserProfile;
    }

    const nextProfile = buildDefaultUserProfile({
      uid,
      email,
      displayName: parsed.data.displayName ?? request.auth?.token.name,
      photoURL: request.auth?.token.picture,
    });

    tx.set(userRef, nextProfile);
    return nextProfile;
  });

  return { profile };
});

/**
 * Returns aggregated user studio usage metrics (projects, exports, AI jobs).
 */
export const getUserUsageStats = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const uid = request.auth.uid;
  const [projectsSnap, jobsSnap, userSnap] = await Promise.all([
    db.collection('projects').where('userId', '==', uid).get(),
    db.collection('aiJobs').where('userId', '==', uid).get(),
    db.collection('users').doc(uid).get(),
  ]);

  let photoCount = 0;
  let videoCount = 0;
  let exportedCount = 0;

  projectsSnap.docs.forEach((doc) => {
    const data = doc.data();
    if (data.mediaType === 'photo') photoCount += 1;
    if (data.mediaType === 'video') videoCount += 1;
    if (data.status === 'exported') exportedCount += 1;
  });

  const completedJobs = jobsSnap.docs.filter((doc) => doc.data().status === 'completed').length;
  const profile = userSnap.exists ? (userSnap.data() as UserProfile) : null;

  return {
    totalProjects: projectsSnap.size,
    photoCount,
    videoCount,
    exportedCount,
    totalAIJobs: jobsSnap.size,
    completedAIJobs: completedJobs,
    aiCreditsRemaining: profile?.aiCreditsRemaining ?? 0,
    aiCreditsMonthlyLimit: profile?.aiCreditsMonthlyLimit ?? 50,
  };
});

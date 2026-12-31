import { HttpsError } from 'firebase-functions/v2/https';
import { OPERATION_CREDIT_COSTS, getConfig } from '../config/env';
import { AIOperationType, UserProfile } from '../types';

export function getCreditCost(operation: AIOperationType): number {
  return OPERATION_CREDIT_COSTS[operation];
}

export function buildDefaultUserProfile(params: {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
}): UserProfile {
  const now = Date.now();
  const { defaultFreeCredits } = getConfig();
  return {
    uid: params.uid,
    email: params.email,
    displayName: params.displayName?.trim() || params.email.split('@')[0] || 'Creator',
    photoURL: params.photoURL,
    plan: 'free',
    aiCreditsRemaining: defaultFreeCredits,
    aiCreditsMonthlyLimit: defaultFreeCredits,
    totalProjects: 0,
    totalExports: 0,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Pure validation helper for deducting credits inside a Firestore transaction.
 */
export function computeRemainingCredits(currentCredits: number, cost: number): number {
  if (cost < 0) {
    throw new HttpsError('invalid-argument', 'Credit cost cannot be negative.');
  }
  if (currentCredits < cost) {
    throw new HttpsError(
      'resource-exhausted',
      `Insufficient AI credits. This operation requires ${cost} credit(s), but you have ${currentCredits} remaining.`
    );
  }
  return currentCredits - cost;
}

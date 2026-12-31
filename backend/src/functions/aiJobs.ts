import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import * as logger from 'firebase-functions/logger';
import { db } from '../services/firebaseAdmin';
import {
  cancelAIJobRequestSchema,
  createAIJobRequestSchema,
} from '../schemas/validation';
import {
  buildDefaultUserProfile,
  computeRemainingCredits,
  getCreditCost,
} from '../services/quotaService';
import { processAIOperation } from '../services/aiProcessor';
import { AIJob, MediaProject, UserProfile } from '../types';

/**
 * Callable function: validates input, verifies project ownership,
 * atomically deducts AI credits, and enqueues an AI job document.
 */
export const createAIJob = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to run AI edits.');
  }

  const parsed = createAIJobRequestSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError(
      'invalid-argument',
      parsed.error.issues.map((issue) => issue.message).join('; ')
    );
  }

  const uid = request.auth.uid;
  const email = request.auth.token.email ?? `${uid}@creator.local`;
  const { projectId, operation, mediaType, prompt, stylePreset, intensity } = parsed.data;
  const creditCost = getCreditCost(operation);

  const projectRef = db.collection('projects').doc(projectId);
  const userRef = db.collection('users').doc(uid);
  const jobRef = db.collection('aiJobs').doc();

  const createdJob = await db.runTransaction(async (tx) => {
    const [projectSnap, userSnap] = await Promise.all([
      tx.get(projectRef),
      tx.get(userRef),
    ]);

    if (!projectSnap.exists) {
      throw new HttpsError('not-found', 'Project not found.');
    }

    const project = projectSnap.data() as MediaProject;
    if (project.userId !== uid) {
      throw new HttpsError('permission-denied', 'You do not own this project.');
    }

    if (project.mediaType !== mediaType) {
      throw new HttpsError(
        'invalid-argument',
        `Media type mismatch: project is '${project.mediaType}', got '${mediaType}'.`
      );
    }

    let profile: UserProfile;
    if (!userSnap.exists) {
      profile = buildDefaultUserProfile({
        uid,
        email,
        displayName: request.auth?.token.name,
      });
    } else {
      profile = userSnap.data() as UserProfile;
    }

    const remainingCredits = computeRemainingCredits(profile.aiCreditsRemaining, creditCost);
    const now = Date.now();

    const job: AIJob = {
      id: jobRef.id,
      userId: uid,
      projectId,
      operation,
      mediaType,
      status: 'queued',
      progress: 10,
      creditCost,
      intensity,
      ...(prompt ? { prompt } : {}),
      ...(stylePreset ? { stylePreset } : {}),
      createdAt: now,
      updatedAt: now,
    };

    tx.set(
      userRef,
      {
        ...profile,
        aiCreditsRemaining: remainingCredits,
        updatedAt: now,
      },
      { merge: true }
    );
    tx.update(projectRef, {
      status: 'processing',
      updatedAt: now,
    });
    tx.set(jobRef, job);

    return job;
  });

  logger.info('AI job queued', {
    jobId: createdJob.id,
    userId: uid,
    projectId,
    operation,
  });

  return {
    jobId: createdJob.id,
    job: createdJob,
  };
});

/**
 * Firestore trigger: executes queued AI jobs asynchronously and writes
 * the resulting adjustments, filters, trims, or captions back to Firestore.
 */
export const processAIJob = onDocumentCreated(
  {
    document: 'aiJobs/{jobId}',
    region: 'us-central1',
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const job = snapshot.data() as AIJob;
    if (job.status !== 'queued') return;

    const jobRef = snapshot.ref;
    const projectRef = db.collection('projects').doc(job.projectId);
    const userRef = db.collection('users').doc(job.userId);

    try {
      await jobRef.update({
        status: 'processing',
        progress: 40,
        updatedAt: Date.now(),
      });

      const projectSnap = await projectRef.get();
      const project = projectSnap.exists ? (projectSnap.data() as MediaProject) : undefined;

      const result = await processAIOperation({
        operation: job.operation,
        mediaType: job.mediaType,
        metadata: project?.metadata,
        prompt: job.prompt,
        stylePreset: job.stylePreset,
        intensity: job.intensity,
      });

      const completedAt = Date.now();
      const batch = db.batch();

      batch.update(jobRef, {
        status: 'completed',
        progress: 100,
        result,
        updatedAt: completedAt,
        completedAt,
      });

      if (projectSnap.exists && project) {
        const nextHistory = Array.from(new Set([...(project.aiHistory ?? []), job.operation]));
        const nextTags = Array.from(
          new Set([...(project.tags ?? []), ...(result.detectedTags ?? [])])
        );

        batch.update(projectRef, {
          status: 'ready',
          aiHistory: nextHistory,
          tags: nextTags,
          updatedAt: completedAt,
        });
      }

      await batch.commit();

      logger.info('AI job completed', {
        jobId: job.id,
        operation: job.operation,
        provider: result.provider,
        processingTimeMs: result.processingTimeMs,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected AI processing error';
      logger.error('AI job failed', { jobId: job.id, error: message });

      const now = Date.now();
      await db.runTransaction(async (tx) => {
        const userSnap = await tx.get(userRef);
        if (userSnap.exists) {
          const profile = userSnap.data() as UserProfile;
          tx.update(userRef, {
            aiCreditsRemaining: Math.min(
              profile.aiCreditsMonthlyLimit,
              profile.aiCreditsRemaining + job.creditCost
            ),
            updatedAt: now,
          });
        }
        tx.update(jobRef, {
          status: 'failed',
          errorMessage: message,
          updatedAt: now,
        });
        tx.update(projectRef, {
          status: 'error',
          updatedAt: now,
        });
      });
    }
  }
);

/**
 * Callable function: allows a user to cancel a queued AI job and refund its credits.
 */
export const cancelAIJob = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const parsed = cancelAIJobRequestSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Valid jobId is required.');
  }

  const uid = request.auth.uid;
  const jobRef = db.collection('aiJobs').doc(parsed.data.jobId);
  const userRef = db.collection('users').doc(uid);

  await db.runTransaction(async (tx) => {
    const jobSnap = await tx.get(jobRef);
    if (!jobSnap.exists) {
      throw new HttpsError('not-found', 'AI job not found.');
    }

    const job = jobSnap.data() as AIJob;
    if (job.userId !== uid) {
      throw new HttpsError('permission-denied', 'Cannot cancel another user job.');
    }

    if (job.status !== 'queued') {
      throw new HttpsError(
        'failed-precondition',
        `Only queued jobs can be cancelled (current status: ${job.status}).`
      );
    }

    const now = Date.now();
    const userSnap = await tx.get(userRef);
    if (userSnap.exists) {
      const profile = userSnap.data() as UserProfile;
      tx.update(userRef, {
        aiCreditsRemaining: Math.min(
          profile.aiCreditsMonthlyLimit,
          profile.aiCreditsRemaining + job.creditCost
        ),
        updatedAt: now,
      });
    }

    tx.update(jobRef, {
      status: 'cancelled',
      updatedAt: now,
    });
  });

  return { cancelled: true, jobId: parsed.data.jobId };
});

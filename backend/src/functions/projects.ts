import { HttpsError, onCall } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { db, storage } from '../services/firebaseAdmin';
import { deleteProjectRequestSchema } from '../schemas/validation';
import { MediaProject } from '../types';

/**
 * Callable function: deletes a project, its associated AI jobs, and any uploaded
 * media objects under users/{uid}/projects/{projectId}/ in Cloud Storage.
 */
export const deleteProjectCascade = onCall({ region: 'us-central1' }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const parsed = deleteProjectRequestSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Valid projectId is required.');
  }

  const uid = request.auth.uid;
  const { projectId } = parsed.data;
  const projectRef = db.collection('projects').doc(projectId);
  const projectSnap = await projectRef.get();

  if (!projectSnap.exists) {
    throw new HttpsError('not-found', 'Project not found.');
  }

  const project = projectSnap.data() as MediaProject;
  if (project.userId !== uid) {
    throw new HttpsError('permission-denied', 'You do not own this project.');
  }

  // Delete associated AI jobs in batch
  const jobsSnap = await db
    .collection('aiJobs')
    .where('userId', '==', uid)
    .where('projectId', '==', projectId)
    .get();

  const batch = db.batch();
  jobsSnap.docs.forEach((doc) => batch.delete(doc.ref));
  batch.delete(projectRef);
  await batch.commit();

  // Best-effort cleanup of Cloud Storage prefix
  try {
    const bucket = storage.bucket();
    await bucket.deleteFiles({
      prefix: `users/${uid}/projects/${projectId}/`,
    });
  } catch (err) {
    logger.warn('Storage prefix cleanup skipped or failed', {
      projectId,
      error: err instanceof Error ? err.message : String(err),
    });
  }

  logger.info('Deleted project cascade', { projectId, userId: uid });
  return { deleted: true, projectId };
});

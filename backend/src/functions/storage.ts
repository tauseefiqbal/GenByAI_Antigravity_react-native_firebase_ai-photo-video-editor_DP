import { onObjectFinalized } from 'firebase-functions/v2/storage';
import * as logger from 'firebase-functions/logger';
import { db } from '../services/firebaseAdmin';

/**
 * Storage trigger: whenever media finishes uploading under
 * users/{userId}/projects/{projectId}/{fileName}, update the project's
 * metadata record with verified size & MIME type.
 */
export const onMediaUploaded = onObjectFinalized(
  { region: 'us-central1' },
  async (event) => {
    const filePath = event.data.name;
    if (!filePath) return;

    const match = /^users\/([^/]+)\/projects\/([^/]+)\/(.+)$/.exec(filePath);
    if (!match) return;

    const [, userId, projectId, fileName] = match;
    const projectRef = db.collection('projects').doc(projectId);
    const snap = await projectRef.get();

    if (!snap.exists) {
      logger.info('Uploaded media has no matching project document yet', {
        filePath,
        projectId,
      });
      return;
    }

    const data = snap.data();
    if (data?.userId !== userId) {
      logger.warn('Storage upload userId mismatch', { filePath, userId });
      return;
    }

    const isExport = fileName.startsWith('export');
    const sizeBytes = Number(event.data.size ?? 0);
    const mimeType = event.data.contentType ?? data.metadata?.mimeType ?? 'application/octet-stream';

    await projectRef.update({
      status: isExport ? 'exported' : 'ready',
      'metadata.sizeBytes': sizeBytes > 0 ? sizeBytes : data.metadata?.sizeBytes ?? 0,
      'metadata.mimeType': mimeType,
      updatedAt: Date.now(),
    });

    logger.info('Synced uploaded media metadata to Firestore', {
      projectId,
      fileName,
      sizeBytes,
      mimeType,
    });
  }
);

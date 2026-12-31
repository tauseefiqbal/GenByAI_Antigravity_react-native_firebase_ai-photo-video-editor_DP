import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices } from '@/config/firebase';
import { AIJob, AIOperationType, MediaProject } from '@/types/domain';
import { demoStore } from './demoStore';

export interface RunAIJobParams {
  userId: string;
  project: MediaProject;
  operation: AIOperationType;
  prompt?: string;
  stylePreset?: string;
  intensity: number;
  isDemo: boolean;
  onStatusUpdate?: (job: AIJob) => void;
}

/**
 * Invokes the Firebase Cloud Function `createAIJob` and listens in real time
 * to `aiJobs/{jobId}` until `processAIJob` finishes. In Demo Mode, executes
 * the matching local AI studio engine with simulated progressive feedback.
 */
export async function executeAIJob(params: RunAIJobParams): Promise<AIJob> {
  if (params.isDemo) {
    const now = Date.now();
    const pendingJob: AIJob = {
      id: `demo-job-${now}`,
      userId: params.userId,
      projectId: params.project.id,
      operation: params.operation,
      mediaType: params.project.mediaType,
      status: 'processing',
      progress: 35,
      creditCost: 1,
      intensity: params.intensity,
      prompt: params.prompt,
      createdAt: now,
      updatedAt: now,
    };
    params.onStatusUpdate?.(pendingJob);

    await new Promise((resolve) => setTimeout(resolve, 450));
    params.onStatusUpdate?.({ ...pendingJob, progress: 75 });
    await new Promise((resolve) => setTimeout(resolve, 350));

    const completed = await demoStore.runLocalAIJob({
      userId: params.userId,
      project: params.project,
      operation: params.operation,
      mediaType: params.project.mediaType,
      prompt: params.prompt,
      intensity: params.intensity,
    });
    params.onStatusUpdate?.(completed);
    return completed;
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase Functions are not configured.');
  }

  const createAIJobFn = httpsCallable<
    {
      projectId: string;
      operation: AIOperationType;
      mediaType: MediaProject['mediaType'];
      prompt?: string;
      stylePreset?: string;
      intensity: number;
    },
    { jobId: string; job: AIJob }
  >(services.functions, 'createAIJob');

  const response = await createAIJobFn({
    projectId: params.project.id,
    operation: params.operation,
    mediaType: params.project.mediaType,
    prompt: params.prompt,
    stylePreset: params.stylePreset,
    intensity: params.intensity,
  });

  const { jobId, job: initialJob } = response.data;
  params.onStatusUpdate?.(initialJob);

  return await new Promise<AIJob>((resolve, reject) => {
    const timeout = setTimeout(() => {
      unsubscribe();
      reject(new Error('AI processing timed out. Please check your Cloud Functions logs.'));
    }, 60_000);

    const unsubscribe = onSnapshot(
      doc(services.db, 'aiJobs', jobId),
      (snap) => {
        if (!snap.exists()) return;
        const job = snap.data() as AIJob;
        params.onStatusUpdate?.(job);

        if (job.status === 'completed') {
          clearTimeout(timeout);
          unsubscribe();
          resolve(job);
        } else if (job.status === 'failed' || job.status === 'cancelled') {
          clearTimeout(timeout);
          unsubscribe();
          reject(new Error(job.errorMessage || `AI job ${job.status}.`));
        }
      },
      (err) => {
        clearTimeout(timeout);
        unsubscribe();
        reject(err);
      }
    );
  });
}

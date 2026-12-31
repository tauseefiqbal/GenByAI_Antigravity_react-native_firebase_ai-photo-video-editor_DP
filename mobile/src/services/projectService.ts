import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getFirebaseServices } from '@/config/firebase';
import {
  createDefaultEditRecipe,
  EditRecipe,
  MediaMetadata,
  MediaProject,
  MediaType,
  ProjectStatus,
} from '@/types/domain';
import { demoStore } from './demoStore';
import { uploadMediaAsset } from './storageService';

export interface CreateProjectInput {
  userId: string;
  title: string;
  mediaType: MediaType;
  localUri: string;
  metadata: MediaMetadata;
  isDemo: boolean;
  onUploadProgress?: (percent: number) => void;
}

export async function createMediaProject(
  input: CreateProjectInput
): Promise<MediaProject> {
  const now = Date.now();
  const projectId = `proj_${now}_${Math.random().toString(36).slice(2, 8)}`;
  const ext = input.mediaType === 'video' ? 'mp4' : 'jpg';

  const uploaded = await uploadMediaAsset({
    userId: input.userId,
    projectId,
    localUri: input.localUri,
    fileName: `original.${ext}`,
    mimeType: input.metadata.mimeType,
    isDemo: input.isDemo,
    onProgress: input.onUploadProgress,
  });

  const project: MediaProject = {
    id: projectId,
    userId: input.userId,
    title: input.title.trim() || `Untitled ${input.mediaType === 'video' ? 'Video' : 'Photo'}`,
    mediaType: input.mediaType,
    status: 'ready',
    originalUrl: uploaded.downloadUrl,
    storagePath: uploaded.storagePath,
    thumbnailUrl: input.mediaType === 'photo' ? uploaded.downloadUrl : undefined,
    metadata: {
      ...input.metadata,
      sizeBytes: uploaded.sizeBytes || input.metadata.sizeBytes,
    },
    edits: createDefaultEditRecipe(input.mediaType, input.metadata.durationSec ?? 15),
    aiHistory: [],
    tags: [input.mediaType],
    createdAt: now,
    updatedAt: now,
  };

  if (input.isDemo) {
    const existing = await demoStore.getProjects(input.userId);
    await demoStore.saveProjects([project, ...existing]);
    return project;
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase Firestore is not configured.');
  }

  await setDoc(doc(services.db, 'projects', projectId), project);
  return project;
}

export function subscribeUserProjects(
  userId: string,
  isDemo: boolean,
  onProjects: (projects: MediaProject[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (isDemo) {
    demoStore.getProjects(userId).then(onProjects).catch((e) => onError?.(e));
    return demoStore.subscribeProjects(() => {
      demoStore.getProjects(userId).then(onProjects).catch((e) => onError?.(e));
    });
  }

  const services = getFirebaseServices();
  if (!services) return () => {};

  const projectsQuery = query(
    collection(services.db, 'projects'),
    where('userId', '==', userId),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    projectsQuery,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as MediaProject);
      onProjects(list);
    },
    (err) => onError?.(err)
  );
}

export async function getProjectById(
  projectId: string,
  userId: string,
  isDemo: boolean
): Promise<MediaProject | null> {
  if (isDemo) {
    const all = await demoStore.getProjects(userId);
    return all.find((p) => p.id === projectId) ?? null;
  }

  const services = getFirebaseServices();
  if (!services) return null;

  const snap = await getDoc(doc(services.db, 'projects', projectId));
  return snap.exists() ? (snap.data() as MediaProject) : null;
}

export async function saveProjectEdits(params: {
  projectId: string;
  userId: string;
  edits: EditRecipe;
  title?: string;
  status?: ProjectStatus;
  exportedUrl?: string;
  aiHistory?: string[];
  tags?: string[];
  isDemo: boolean;
}): Promise<void> {
  const updatedAt = Date.now();

  if (params.isDemo) {
    const all = await demoStore.getProjects(params.userId);
    const next = all.map((p) =>
      p.id === params.projectId
        ? {
            ...p,
            edits: params.edits,
            ...(params.title !== undefined ? { title: params.title } : {}),
            ...(params.status !== undefined ? { status: params.status } : {}),
            ...(params.exportedUrl !== undefined ? { exportedUrl: params.exportedUrl } : {}),
            ...(params.aiHistory !== undefined ? { aiHistory: params.aiHistory } : {}),
            ...(params.tags !== undefined ? { tags: params.tags } : {}),
            updatedAt,
          }
        : p
    );
    await demoStore.saveProjects(next);
    return;
  }

  const services = getFirebaseServices();
  if (!services) return;

  await updateDoc(doc(services.db, 'projects', params.projectId), {
    edits: params.edits,
    ...(params.title !== undefined ? { title: params.title } : {}),
    ...(params.status !== undefined ? { status: params.status } : {}),
    ...(params.exportedUrl !== undefined ? { exportedUrl: params.exportedUrl } : {}),
    ...(params.aiHistory !== undefined ? { aiHistory: params.aiHistory } : {}),
    ...(params.tags !== undefined ? { tags: params.tags } : {}),
    updatedAt,
  });
}

export async function deleteMediaProject(
  projectId: string,
  userId: string,
  isDemo: boolean
): Promise<void> {
  if (isDemo) {
    const all = await demoStore.getProjects(userId);
    await demoStore.saveProjects(all.filter((p) => p.id !== projectId));
    return;
  }

  const services = getFirebaseServices();
  if (!services) return;

  try {
    const deleteFn = httpsCallable<{ projectId: string }, { deleted: boolean }>(
      services.functions,
      'deleteProjectCascade'
    );
    await deleteFn({ projectId });
  } catch {
    // Fallback direct document deletion if callable isn't deployed
    await deleteDoc(doc(services.db, 'projects', projectId));
  }
}

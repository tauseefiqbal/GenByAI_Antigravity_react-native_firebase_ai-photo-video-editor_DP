import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { getFirebaseServices } from '@/config/firebase';

export interface UploadMediaParams {
  userId: string;
  projectId: string;
  localUri: string;
  fileName: string;
  mimeType: string;
  isDemo: boolean;
  onProgress?: (percent: number) => void;
}

export interface UploadMediaResult {
  downloadUrl: string;
  storagePath: string;
  sizeBytes: number;
}

export async function uploadMediaAsset(
  params: UploadMediaParams
): Promise<UploadMediaResult> {
  const storagePath = `users/${params.userId}/projects/${params.projectId}/${params.fileName}`;

  if (params.isDemo) {
    params.onProgress?.(40);
    await new Promise((resolve) => setTimeout(resolve, 250));
    params.onProgress?.(100);
    return {
      downloadUrl: params.localUri,
      storagePath,
      sizeBytes: 1_200_000,
    };
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase Storage is not configured.');
  }

  const response = await fetch(params.localUri);
  const blob = await response.blob();
  const storageRef = ref(services.storage, storagePath);

  const uploadTask = uploadBytesResumable(storageRef, blob, {
    contentType: params.mimeType,
  });

  await new Promise<void>((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          params.onProgress?.(pct);
        }
      },
      (error) => reject(error),
      () => resolve()
    );
  });

  const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
  return {
    downloadUrl,
    storagePath,
    sizeBytes: blob.size,
  };
}

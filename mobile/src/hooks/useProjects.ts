import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  createMediaProject,
  deleteMediaProject,
  subscribeUserProjects,
} from '@/services/projectService';
import { MediaMetadata, MediaProject, MediaType } from '@/types/domain';

export function useProjects() {
  const { session } = useAuth();
  const [projects, setProjects] = useState<MediaProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeUserProjects(
      session.uid,
      session.isDemo,
      (items) => {
        setProjects(items);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [session]);

  const createProject = useCallback(
    async (params: {
      title: string;
      mediaType: MediaType;
      localUri: string;
      metadata: MediaMetadata;
      onUploadProgress?: (percent: number) => void;
    }) => {
      if (!session) throw new Error('You must be signed in to create a project.');
      return createMediaProject({
        ...params,
        userId: session.uid,
        isDemo: session.isDemo,
      });
    },
    [session]
  );

  const removeProject = useCallback(
    async (projectId: string) => {
      if (!session) return;
      await deleteMediaProject(projectId, session.uid, session.isDemo);
    },
    [session]
  );

  return {
    projects,
    loading,
    error,
    createProject,
    removeProject,
  };
}

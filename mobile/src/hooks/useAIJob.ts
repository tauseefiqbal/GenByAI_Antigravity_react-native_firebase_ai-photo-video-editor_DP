import { useCallback, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { executeAIJob } from '@/services/aiService';
import { AIJob, AIOperationType, MediaProject } from '@/types/domain';

export function useAIJob() {
  const { session } = useAuth();
  const [activeJob, setActiveJob] = useState<AIJob | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runOperation = useCallback(
    async (params: {
      project: MediaProject;
      operation: AIOperationType;
      prompt?: string;
      stylePreset?: string;
      intensity?: number;
    }): Promise<AIJob | null> => {
      if (!session) {
        setError('Please sign in to run AI tools.');
        return null;
      }

      setIsRunning(true);
      setError(null);

      try {
        const completedJob = await executeAIJob({
          userId: session.uid,
          project: params.project,
          operation: params.operation,
          prompt: params.prompt,
          stylePreset: params.stylePreset,
          intensity: params.intensity ?? 80,
          isDemo: session.isDemo,
          onStatusUpdate: (job) => setActiveJob(job),
        });
        setActiveJob(completedJob);
        return completedJob;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'AI processing failed.';
        setError(message);
        return null;
      } finally {
        setIsRunning(false);
      }
    },
    [session]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    activeJob,
    isRunning,
    error,
    runOperation,
    clearError,
  };
}

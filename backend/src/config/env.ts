import { AIOperationType } from '../types';

export interface BackendConfig {
  aiProvider: 'gemini' | 'openai' | 'local-engine';
  geminiApiKey?: string;
  openaiApiKey?: string;
  defaultFreeCredits: number;
  maxActiveJobsPerUser: number;
}

export const OPERATION_CREDIT_COSTS: Record<AIOperationType, number> = {
  auto_enhance: 1,
  magic_denoise: 1,
  color_grade: 1,
  background_remove: 2,
  style_transfer: 2,
  smart_trim: 2,
  auto_captions: 2,
  upscale_4k: 3,
};

export function getConfig(): BackendConfig {
  const rawProvider = process.env.AI_PROVIDER;
  const aiProvider =
    rawProvider === 'gemini' || rawProvider === 'openai'
      ? rawProvider
      : 'local-engine';

  const parsedCredits = Number.parseInt(process.env.DEFAULT_FREE_CREDITS ?? '50', 10);

  return {
    aiProvider,
    geminiApiKey: process.env.GEMINI_API_KEY || undefined,
    openaiApiKey: process.env.OPENAI_API_KEY || undefined,
    defaultFreeCredits: Number.isFinite(parsedCredits) && parsedCredits > 0 ? parsedCredits : 50,
    maxActiveJobsPerUser: 5,
  };
}

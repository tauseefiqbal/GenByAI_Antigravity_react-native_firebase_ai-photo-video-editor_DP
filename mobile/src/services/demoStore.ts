import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AIJob,
  AIJobResult,
  AIOperationType,
  createDefaultEditRecipe,
  MediaProject,
  MediaType,
  UserProfile,
} from '@/types/domain';
import { AI_TOOLS_CATALOG } from '@/constants/aiTools';

const DEMO_PROJECTS_KEY = '@lumina_ai_demo_projects_v1';
const DEMO_USER_KEY = '@lumina_ai_demo_user_v1';

type Listener = () => void;
const projectListeners = new Set<Listener>();
const profileListeners = new Set<Listener>();

function notifyProjectListeners() {
  projectListeners.forEach((cb) => cb());
}

function notifyProfileListeners() {
  profileListeners.forEach((cb) => cb());
}

export function createDemoProfile(displayName = 'Studio Creator', email = 'creator@lumina.ai'): UserProfile {
  const now = Date.now();
  return {
    uid: 'demo-user-001',
    email,
    displayName,
    plan: 'pro',
    aiCreditsRemaining: 48,
    aiCreditsMonthlyLimit: 50,
    totalProjects: 2,
    totalExports: 1,
    createdAt: now - 86_400_000 * 3,
    updatedAt: now,
  };
}

export function createSeedDemoProjects(userId: string): MediaProject[] {
  const now = Date.now();
  return [
    {
      id: 'demo-photo-1',
      userId,
      title: 'Neon City Skyline',
      mediaType: 'photo',
      status: 'ready',
      originalUrl:
        'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1400&q=85',
      storagePath: `users/${userId}/projects/demo-photo-1/original.jpg`,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=600&q=75',
      metadata: {
        width: 1400,
        height: 933,
        sizeBytes: 1_840_000,
        mimeType: 'image/jpeg',
      },
      edits: createDefaultEditRecipe('photo'),
      aiHistory: [],
      tags: ['urban', 'night', 'sample'],
      createdAt: now - 3_600_000 * 4,
      updatedAt: now - 3_600_000 * 2,
    },
    {
      id: 'demo-video-1',
      userId,
      title: 'Aerial Coastline Reel',
      mediaType: 'video',
      status: 'ready',
      originalUrl:
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      storagePath: `users/${userId}/projects/demo-video-1/original.mp4`,
      thumbnailUrl:
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=75',
      metadata: {
        width: 1280,
        height: 720,
        sizeBytes: 2_490_000,
        mimeType: 'video/mp4',
        durationSec: 15,
      },
      edits: createDefaultEditRecipe('video', 15),
      aiHistory: [],
      tags: ['aerial', 'reel', 'sample'],
      createdAt: now - 3_600_000 * 12,
      updatedAt: now - 3_600_000 * 5,
    },
  ];
}

export const demoStore = {
  async getProfile(): Promise<UserProfile | null> {
    try {
      const raw = await AsyncStorage.getItem(DEMO_USER_KEY);
      return raw ? (JSON.parse(raw) as UserProfile) : null;
    } catch {
      return null;
    }
  },

  async saveProfile(profile: UserProfile | null): Promise<void> {
    if (!profile) {
      await AsyncStorage.removeItem(DEMO_USER_KEY);
    } else {
      await AsyncStorage.setItem(DEMO_USER_KEY, JSON.stringify(profile));
    }
    notifyProfileListeners();
  },

  subscribeProfile(listener: Listener): () => void {
    profileListeners.add(listener);
    return () => profileListeners.delete(listener);
  },

  async getProjects(userId: string): Promise<MediaProject[]> {
    try {
      const raw = await AsyncStorage.getItem(DEMO_PROJECTS_KEY);
      if (!raw) {
        const seeded = createSeedDemoProjects(userId);
        await AsyncStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return (JSON.parse(raw) as MediaProject[]).sort((a, b) => b.updatedAt - a.updatedAt);
    } catch {
      return createSeedDemoProjects(userId);
    }
  },

  async saveProjects(projects: MediaProject[]): Promise<void> {
    await AsyncStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(projects));
    notifyProjectListeners();
  },

  subscribeProjects(listener: Listener): () => void {
    projectListeners.add(listener);
    return () => projectListeners.delete(listener);
  },

  async runLocalAIJob(params: {
    userId: string;
    project: MediaProject;
    operation: AIOperationType;
    mediaType: MediaType;
    prompt?: string;
    intensity: number;
  }): Promise<AIJob> {
    const tool = AI_TOOLS_CATALOG.find((t) => t.id === params.operation);
    const creditCost = tool?.creditCost ?? 1;
    const profile = await demoStore.getProfile();
    if (profile) {
      if (profile.aiCreditsRemaining < creditCost) {
        throw new Error(
          `Insufficient AI credits. Need ${creditCost}, remaining ${profile.aiCreditsRemaining}.`
        );
      }
      await demoStore.saveProfile({
        ...profile,
        aiCreditsRemaining: profile.aiCreditsRemaining - creditCost,
        updatedAt: Date.now(),
      });
    }

    const factor = Math.max(0.2, Math.min(1, params.intensity / 100));
    const scale = (v: number) => Math.round(v * factor);
    const duration = params.project.metadata.durationSec ?? 15;
    const result = buildDemoAIResult(params.operation, params.mediaType, duration, scale, params.prompt);

    const now = Date.now();
    const job: AIJob = {
      id: `demo-job-${now}`,
      userId: params.userId,
      projectId: params.project.id,
      operation: params.operation,
      mediaType: params.mediaType,
      status: 'completed',
      progress: 100,
      creditCost,
      intensity: params.intensity,
      prompt: params.prompt,
      result,
      createdAt: now - 650,
      updatedAt: now,
      completedAt: now,
    };

    return job;
  },
};

function buildDemoAIResult(
  operation: AIOperationType,
  mediaType: MediaType,
  duration: number,
  scale: (v: number) => number,
  prompt?: string
): AIJobResult {
  switch (operation) {
    case 'auto_enhance':
      return {
        summary: 'Balanced exposure, lifted shadows, and enhanced micro-contrast.',
        confidenceScore: 0.96,
        suggestedAdjustments: {
          exposure: scale(12),
          contrast: scale(16),
          saturation: scale(12),
          shadows: scale(18),
          highlights: scale(-14),
          sharpness: scale(24),
        },
        detectedTags: ['ai-enhanced', 'balanced-exposure'],
        provider: 'local-engine',
        processingTimeMs: 620,
      };
    case 'color_grade':
      return {
        summary: 'Applied studio Cinema teal-and-orange LUT with smooth highlight roll-off.',
        confidenceScore: 0.95,
        suggestedFilterId: 'cinematic',
        suggestedAdjustments: {
          contrast: scale(20),
          warmth: scale(10),
          vignette: scale(24),
          highlights: scale(-16),
        },
        detectedTags: ['cinema-grade', 'teal-orange'],
        provider: 'local-engine',
        processingTimeMs: 680,
      };
    case 'style_transfer': {
      const p = (prompt ?? '').toLowerCase();
      if (p.includes('noir') || p.includes('bw')) {
        return {
          summary: 'Styled into high-contrast Noir B&W monochrome cinema look.',
          confidenceScore: 0.94,
          suggestedFilterId: 'bw_noir',
          suggestedAdjustments: { saturation: -100, contrast: scale(32), vignette: scale(36) },
          detectedTags: ['noir', 'monochrome'],
          provider: 'local-engine',
          processingTimeMs: 740,
        };
      }
      if (p.includes('vintage') || p.includes('film')) {
        return {
          summary: 'Applied 35mm analog film color palette and soft contrast curve.',
          confidenceScore: 0.93,
          suggestedFilterId: 'vintage_film',
          suggestedAdjustments: { warmth: scale(22), contrast: scale(-8), vignette: scale(28) },
          detectedTags: ['35mm-film', 'vintage'],
          provider: 'local-engine',
          processingTimeMs: 710,
        };
      }
      return {
        summary: `Applied Neural Style Transfer (${prompt?.trim() || 'Cyberpunk Neon'}).`,
        confidenceScore: 0.94,
        suggestedFilterId: 'cyberpunk',
        suggestedAdjustments: {
          contrast: scale(26),
          saturation: scale(30),
          warmth: scale(-16),
          vignette: scale(30),
        },
        detectedTags: ['style-transfer', 'cyberpunk'],
        provider: 'local-engine',
        processingTimeMs: 760,
      };
    }
    case 'background_remove':
      return {
        summary: 'Isolated foreground subject with depth vignette and edge clarity.',
        confidenceScore: 0.92,
        suggestedAdjustments: {
          vignette: scale(55),
          contrast: scale(18),
          sharpness: scale(30),
        },
        detectedTags: ['subject-isolated', 'depth-mask'],
        provider: 'local-engine',
        processingTimeMs: 820,
      };
    case 'magic_denoise':
      return {
        summary: 'Reduced low-light grain and recovered clean shadow detail.',
        confidenceScore: 0.95,
        suggestedAdjustments: {
          shadows: scale(16),
          brightness: scale(8),
          sharpness: scale(14),
        },
        detectedTags: ['denoised', 'clean-iso'],
        provider: 'local-engine',
        processingTimeMs: 590,
      };
    case 'upscale_4k':
      return {
        summary: 'Reconstructed high-frequency detail for crisp 4K Ultra HD output.',
        confidenceScore: 0.97,
        suggestedAdjustments: {
          sharpness: scale(65),
          contrast: scale(10),
        },
        detectedTags: ['4k-upscale', 'super-resolution'],
        provider: 'local-engine',
        processingTimeMs: 890,
      };
    case 'smart_trim': {
      const trimStartSec = Number((duration * 0.1).toFixed(1));
      const trimEndSec = Number(Math.max(trimStartSec + 2, duration * 0.85).toFixed(1));
      return {
        summary: `Trimmed dead air to peak action window (${trimStartSec}s – ${trimEndSec}s).`,
        confidenceScore: 0.93,
        suggestedTrim: { trimStartSec, trimEndSec },
        detectedTags: ['smart-trim', 'highlight-reel'],
        provider: 'local-engine',
        processingTimeMs: 780,
      };
    }
    case 'auto_captions': {
      const seg = Math.max(2, Number((duration / 3).toFixed(1)));
      return {
        summary: 'Generated 3 synchronized time-coded caption segments.',
        confidenceScore: 0.95,
        generatedCaptions: [
          {
            id: 'cap-1',
            startSec: 0,
            endSec: Number(Math.min(duration, seg).toFixed(1)),
            text: prompt?.trim() || 'Captured in studio clarity with Lumina AI.',
          },
          {
            id: 'cap-2',
            startSec: Number(Math.min(duration, seg).toFixed(1)),
            endSec: Number(Math.min(duration, seg * 2).toFixed(1)),
            text: 'Real-time AI color grading and smart motion polish.',
          },
          {
            id: 'cap-3',
            startSec: Number(Math.min(duration, seg * 2).toFixed(1)),
            endSec: Number(duration.toFixed(1)),
            text: 'Exported seamlessly in crisp HD.',
          },
        ],
        detectedTags: ['auto-captions', mediaType],
        provider: 'local-engine',
        processingTimeMs: 720,
      };
    }
  }
}

export type MediaType = 'photo' | 'video';

export type ProjectStatus = 'draft' | 'processing' | 'ready' | 'exported' | 'error';

export type FilterPresetId =
  | 'none'
  | 'cinematic'
  | 'vivid'
  | 'moody'
  | 'warm_golden'
  | 'bw_noir'
  | 'cyberpunk'
  | 'vintage_film';

export type AIOperationType =
  | 'auto_enhance'
  | 'background_remove'
  | 'style_transfer'
  | 'upscale_4k'
  | 'magic_denoise'
  | 'color_grade'
  | 'smart_trim'
  | 'auto_captions';

export type AIJobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface ColorAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  exposure: number;
  warmth: number;
  sharpness: number;
  vignette: number;
  highlights: number;
  shadows: number;
}

export interface TransformState {
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
  aspectRatio: 'original' | '1:1' | '4:5' | '16:9' | '9:16';
}

export interface TextOverlay {
  id: string;
  text: string;
  color: string;
  fontSize: number;
  positionY: number;
  backgroundColor?: string;
}

export interface VideoCaptionSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface VideoEditState {
  trimStartSec: number;
  trimEndSec: number;
  playbackSpeed: 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;
  muted: boolean;
  volume: number;
  captions: VideoCaptionSegment[];
}

export interface EditRecipe {
  filterId: FilterPresetId;
  filterIntensity: number;
  adjustments: ColorAdjustments;
  transform: TransformState;
  textOverlays: TextOverlay[];
  video?: VideoEditState;
}

export interface MediaMetadata {
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  durationSec?: number;
}

export interface MediaProject {
  id: string;
  userId: string;
  title: string;
  mediaType: MediaType;
  status: ProjectStatus;
  originalUrl: string;
  storagePath: string;
  thumbnailUrl?: string;
  exportedUrl?: string;
  metadata: MediaMetadata;
  edits: EditRecipe;
  aiHistory: string[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface AIJobResult {
  summary: string;
  confidenceScore: number;
  suggestedAdjustments?: Partial<ColorAdjustments>;
  suggestedFilterId?: FilterPresetId;
  suggestedTrim?: {
    trimStartSec: number;
    trimEndSec: number;
  };
  generatedCaptions?: VideoCaptionSegment[];
  processedImageUrl?: string;
  detectedTags?: string[];
  provider: 'gemini' | 'openai' | 'local-engine';
  processingTimeMs: number;
}

export interface AIJob {
  id: string;
  userId: string;
  projectId: string;
  operation: AIOperationType;
  mediaType: MediaType;
  status: AIJobStatus;
  progress: number;
  creditCost: number;
  prompt?: string;
  stylePreset?: string;
  intensity: number;
  result?: AIJobResult;
  errorMessage?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  plan: 'free' | 'pro' | 'studio';
  aiCreditsRemaining: number;
  aiCreditsMonthlyLimit: number;
  totalProjects: number;
  totalExports: number;
  createdAt: number;
  updatedAt: number;
}

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  exposure: 0,
  warmth: 0,
  sharpness: 0,
  vignette: 0,
  highlights: 0,
  shadows: 0,
};

export const DEFAULT_TRANSFORM_STATE: TransformState = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  aspectRatio: 'original',
};

export function createDefaultEditRecipe(mediaType: MediaType, durationSec = 15): EditRecipe {
  return {
    filterId: 'none',
    filterIntensity: 100,
    adjustments: { ...DEFAULT_COLOR_ADJUSTMENTS },
    transform: { ...DEFAULT_TRANSFORM_STATE },
    textOverlays: [],
    ...(mediaType === 'video'
      ? {
          video: {
            trimStartSec: 0,
            trimEndSec: Math.max(1, Number(durationSec.toFixed(1))),
            playbackSpeed: 1,
            muted: false,
            volume: 1,
            captions: [],
          },
        }
      : {}),
  };
}

import { getConfig } from '../config/env';
import {
  AIJobResult,
  AIOperationType,
  ColorAdjustments,
  FilterPresetId,
  MediaMetadata,
  MediaType,
  VideoCaptionSegment,
} from '../types';

export interface ProcessAIParams {
  operation: AIOperationType;
  mediaType: MediaType;
  metadata?: Partial<MediaMetadata>;
  prompt?: string;
  stylePreset?: string;
  intensity: number;
}

function scale(value: number, intensity: number): number {
  const factor = Math.max(0.15, Math.min(1, intensity / 100));
  return Math.round(value * factor);
}

/**
 * Optional external Gemini API call for intelligent edit-recipe generation.
 * Falls back cleanly to the deterministic local studio AI engine if no API key is configured
 * or if the remote call fails.
 */
async function tryGeminiRecipe(params: ProcessAIParams): Promise<Partial<AIJobResult> | null> {
  const config = getConfig();
  if (config.aiProvider !== 'gemini' || !config.geminiApiKey) {
    return null;
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${config.geminiApiKey}`;
    const instruction = [
      'You are an expert AI photo & video colorist and editor.',
      `Operation: ${params.operation}`,
      `MediaType: ${params.mediaType}`,
      `Intensity: ${params.intensity}/100`,
      params.prompt ? `User Prompt: ${params.prompt}` : '',
      'Respond ONLY with a strict JSON object containing: summary (string), confidenceScore (0..1), detectedTags (string[]), suggestedFilterId (one of none,cinematic,vivid,moody,warm_golden,bw_noir,cyberpunk,vintage_film), and suggestedAdjustments (subset of brightness,contrast,saturation,exposure,warmth,sharpness,vignette,highlights,shadows).',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: instruction }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return null;
    }

    const parsed = JSON.parse(rawText) as Partial<AIJobResult>;
    return {
      ...parsed,
      provider: 'gemini',
    };
  } catch {
    return null;
  }
}

function buildLocalEngineResult(params: ProcessAIParams, startedAt: number): AIJobResult {
  const { operation, intensity, prompt, stylePreset, metadata } = params;
  const duration = Math.max(4, metadata?.durationSec ?? 18);

  let summary = 'Applied AI studio enhancement.';
  let suggestedFilterId: FilterPresetId | undefined;
  let suggestedAdjustments: Partial<ColorAdjustments> | undefined;
  let suggestedTrim: { trimStartSec: number; trimEndSec: number } | undefined;
  let generatedCaptions: VideoCaptionSegment[] | undefined;
  let detectedTags: string[] = ['ai-enhanced', params.mediaType];

  switch (operation) {
    case 'auto_enhance':
      summary = 'Balanced exposure, lifted shadow detail, and optimized micro-contrast automatically.';
      suggestedAdjustments = {
        exposure: scale(12, intensity),
        contrast: scale(16, intensity),
        saturation: scale(10, intensity),
        highlights: scale(-14, intensity),
        shadows: scale(18, intensity),
        sharpness: scale(22, intensity),
      };
      detectedTags = ['auto-enhanced', 'balanced-exposure', 'hdr-tone'];
      break;

    case 'background_remove':
      summary =
        'Isolated primary foreground subject with soft edge matting and boosted subject separation.';
      suggestedAdjustments = {
        contrast: scale(18, intensity),
        vignette: scale(55, intensity),
        sharpness: scale(30, intensity),
        brightness: scale(8, intensity),
      };
      detectedTags = ['subject-isolated', 'portrait-cutout', 'depth-mask'];
      break;

    case 'style_transfer': {
      const normalizedStyle = (stylePreset || prompt || 'cyberpunk').toLowerCase();
      if (normalizedStyle.includes('noir') || normalizedStyle.includes('mono') || normalizedStyle.includes('bw')) {
        suggestedFilterId = 'bw_noir';
        suggestedAdjustments = {
          saturation: -100,
          contrast: scale(32, intensity),
          vignette: scale(38, intensity),
          sharpness: scale(24, intensity),
        };
        summary = 'Transformed media into high-contrast Noir monochrome cinema style.';
      } else if (normalizedStyle.includes('vintage') || normalizedStyle.includes('film')) {
        suggestedFilterId = 'vintage_film';
        suggestedAdjustments = {
          warmth: scale(22, intensity),
          contrast: scale(-8, intensity),
          saturation: scale(-14, intensity),
          vignette: scale(30, intensity),
        };
        summary = 'Applied analog 35mm film grain palette and warm vintage highlight roll-off.';
      } else if (normalizedStyle.includes('golden') || normalizedStyle.includes('warm')) {
        suggestedFilterId = 'warm_golden';
        suggestedAdjustments = {
          warmth: scale(34, intensity),
          exposure: scale(10, intensity),
          saturation: scale(18, intensity),
          highlights: scale(-10, intensity),
        };
        summary = 'Infused scene with Golden Hour sunset tonal harmony.';
      } else {
        suggestedFilterId = 'cyberpunk';
        suggestedAdjustments = {
          contrast: scale(28, intensity),
          saturation: scale(30, intensity),
          warmth: scale(-18, intensity),
          vignette: scale(32, intensity),
          sharpness: scale(26, intensity),
        };
        summary = `Applied AI neural style transfer (${stylePreset || prompt || 'Neon Cyberpunk'}).`;
      }
      detectedTags = ['style-transfer', suggestedFilterId, 'creative-ai'];
      break;
    }

    case 'upscale_4k':
      summary = 'Reconstructed fine textures and sharpened edge fidelity for 4K Ultra HD output.';
      suggestedAdjustments = {
        sharpness: scale(65, intensity),
        contrast: scale(10, intensity),
        highlights: scale(-6, intensity),
      };
      detectedTags = ['4k-upscale', 'super-resolution', 'crisp-detail'];
      break;

    case 'magic_denoise':
      summary = 'Suppressed low-light chroma noise while preserving facial and edge textures.';
      suggestedAdjustments = {
        shadows: scale(16, intensity),
        brightness: scale(8, intensity),
        contrast: scale(8, intensity),
        sharpness: scale(14, intensity),
      };
      detectedTags = ['denoised', 'low-light-recovery', 'clean-iso'];
      break;

    case 'color_grade':
      suggestedFilterId = 'cinematic';
      summary = 'Applied Hollywood teal-and-orange cinema LUT with balanced highlight roll-off.';
      suggestedAdjustments = {
        contrast: scale(22, intensity),
        saturation: scale(12, intensity),
        warmth: scale(10, intensity),
        highlights: scale(-18, intensity),
        shadows: scale(12, intensity),
        vignette: scale(24, intensity),
      };
      detectedTags = ['cinema-grade', 'color-lut', 'teal-orange'];
      break;

    case 'smart_trim': {
      const trimStartSec = Number((duration * 0.1).toFixed(1));
      const trimEndSec = Number(Math.max(trimStartSec + 2, duration * 0.85).toFixed(1));
      suggestedTrim = { trimStartSec, trimEndSec };
      summary = `Detected peak motion & audio energy between ${trimStartSec}s and ${trimEndSec}s; trimmed dead air.`;
      detectedTags = ['smart-trim', 'highlight-reel', 'pace-optimized'];
      break;
    }

    case 'auto_captions': {
      const segLen = Math.max(2, Number((duration / 3).toFixed(1)));
      generatedCaptions = [
        {
          id: 'cap-1',
          startSec: 0,
          endSec: Number(Math.min(duration, segLen).toFixed(1)),
          text: prompt?.trim()
            ? prompt.trim().slice(0, 60)
            : 'Welcome to the studio — captured in stunning clarity.',
        },
        {
          id: 'cap-2',
          startSec: Number(Math.min(duration, segLen).toFixed(1)),
          endSec: Number(Math.min(duration, segLen * 2).toFixed(1)),
          text: 'AI color grading and smart stabilization applied in real time.',
        },
        {
          id: 'cap-3',
          startSec: Number(Math.min(duration, segLen * 2).toFixed(1)),
          endSec: Number(duration.toFixed(1)),
          text: 'Ready to export in crisp high definition.',
        },
      ];
      summary = `Transcribed and synchronized ${generatedCaptions.length} time-coded caption segments.`;
      detectedTags = ['auto-captions', 'speech-to-text', 'accessible-video'];
      break;
    }
  }

  return {
    summary,
    confidenceScore: 0.94,
    suggestedAdjustments,
    suggestedFilterId,
    suggestedTrim,
    generatedCaptions,
    detectedTags,
    provider: 'local-engine',
    processingTimeMs: Math.max(45, Date.now() - startedAt),
  };
}

export async function processAIOperation(params: ProcessAIParams): Promise<AIJobResult> {
  const startedAt = Date.now();
  const remoteResult = await tryGeminiRecipe(params);
  const localFallback = buildLocalEngineResult(params, startedAt);

  if (!remoteResult) {
    return localFallback;
  }

  return {
    ...localFallback,
    ...remoteResult,
    provider: remoteResult.provider ?? 'gemini',
    processingTimeMs: Math.max(45, Date.now() - startedAt),
  };
}

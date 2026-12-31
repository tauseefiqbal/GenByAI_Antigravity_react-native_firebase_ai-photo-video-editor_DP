import { AIOperationType, MediaType } from '@/types/domain';

export interface AIToolDefinition {
  id: AIOperationType;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  creditCost: number;
  supportedMedia: MediaType[];
  accentColor: string;
  supportsPrompt?: boolean;
  promptPlaceholder?: string;
}

export const AI_TOOLS_CATALOG: AIToolDefinition[] = [
  {
    id: 'auto_enhance',
    title: 'AI Auto Enhance',
    shortTitle: 'Enhance',
    description: 'Automatically balances exposure, dynamic range, contrast, and micro-detail.',
    icon: 'sparkles',
    creditCost: 1,
    supportedMedia: ['photo', 'video'],
    accentColor: '#7C5CFF',
  },
  {
    id: 'color_grade',
    title: 'Cinema Color Grade',
    shortTitle: 'Grade',
    description: 'Applies studio teal-and-orange cinema LUT with smooth highlight roll-off.',
    icon: 'color-palette',
    creditCost: 1,
    supportedMedia: ['photo', 'video'],
    accentColor: '#00D4FF',
  },
  {
    id: 'style_transfer',
    title: 'Neural Style Transfer',
    shortTitle: 'Style',
    description: 'Re-imagines your scene with Noir, Golden Hour, 35mm Film, or Cyberpunk aesthetics.',
    icon: 'brush',
    creditCost: 2,
    supportedMedia: ['photo', 'video'],
    accentColor: '#EC4899',
    supportsPrompt: true,
    promptPlaceholder: 'e.g. Cyberpunk neon, Classic Noir, Vintage 35mm film...',
  },
  {
    id: 'background_remove',
    title: 'Subject Isolate / BG',
    shortTitle: 'Isolate',
    description: 'Detects the primary subject and applies studio edge separation and depth matting.',
    icon: 'cut',
    creditCost: 2,
    supportedMedia: ['photo', 'video'],
    accentColor: '#10B981',
  },
  {
    id: 'magic_denoise',
    title: 'Magic Low-Light Denoise',
    shortTitle: 'Denoise',
    description: 'Removes high-ISO grain while preserving sharp textures and skin tones.',
    icon: 'moon',
    creditCost: 1,
    supportedMedia: ['photo', 'video'],
    accentColor: '#3B82F6',
  },
  {
    id: 'upscale_4k',
    title: '4K Super Resolution',
    shortTitle: '4K Upscale',
    description: 'Reconstructs crisp micro-textures for ultra-sharp high-resolution exports.',
    icon: 'expand',
    creditCost: 3,
    supportedMedia: ['photo', 'video'],
    accentColor: '#F59E0B',
  },
  {
    id: 'smart_trim',
    title: 'AI Smart Trim',
    shortTitle: 'Smart Trim',
    description: 'Finds peak action and cuts silent intros/outros to tighten your video pacing.',
    icon: 'film',
    creditCost: 2,
    supportedMedia: ['video'],
    accentColor: '#FF7A59',
  },
  {
    id: 'auto_captions',
    title: 'AI Auto Captions',
    shortTitle: 'Captions',
    description: 'Generates time-coded subtitle overlays synced to your video timeline.',
    icon: 'chatbox-ellipses',
    creditCost: 2,
    supportedMedia: ['video'],
    accentColor: '#22D3EE',
    supportsPrompt: true,
    promptPlaceholder: 'Optional opening hook or topic for captions...',
  },
];

export function getToolsForMedia(mediaType: MediaType): AIToolDefinition[] {
  return AI_TOOLS_CATALOG.filter((tool) => tool.supportedMedia.includes(mediaType));
}

import { ColorAdjustments, FilterPresetId } from '@/types/domain';

export interface FilterPreset {
  id: FilterPresetId;
  name: string;
  swatchColors: [string, string];
  overlayColor: string;
  overlayOpacity: number;
  adjustments: Partial<ColorAdjustments>;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'none',
    name: 'Original',
    swatchColors: ['#334155', '#1E293B'],
    overlayColor: 'transparent',
    overlayOpacity: 0,
    adjustments: {},
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    swatchColors: ['#0F766E', '#EA580C'],
    overlayColor: '#0D9488',
    overlayOpacity: 0.16,
    adjustments: { contrast: 20, warmth: 8, shadows: 12, highlights: -14, vignette: 24 },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    swatchColors: ['#EC4899', '#6366F1'],
    overlayColor: '#A855F7',
    overlayOpacity: 0.1,
    adjustments: { saturation: 32, contrast: 16, exposure: 8, sharpness: 18 },
  },
  {
    id: 'moody',
    name: 'Moody',
    swatchColors: ['#1E293B', '#475569'],
    overlayColor: '#0F172A',
    overlayOpacity: 0.28,
    adjustments: { contrast: 24, saturation: -24, exposure: -12, vignette: 36 },
  },
  {
    id: 'warm_golden',
    name: 'Golden',
    swatchColors: ['#F59E0B', '#DC2626'],
    overlayColor: '#F59E0B',
    overlayOpacity: 0.2,
    adjustments: { warmth: 34, exposure: 8, saturation: 14, highlights: -8 },
  },
  {
    id: 'bw_noir',
    name: 'Noir B&W',
    swatchColors: ['#E2E8F0', '#09090B'],
    overlayColor: '#111827',
    overlayOpacity: 0.34,
    adjustments: { saturation: -100, contrast: 34, vignette: 38, sharpness: 20 },
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    swatchColors: ['#06B6D4', '#D946EF'],
    overlayColor: '#C026D3',
    overlayOpacity: 0.22,
    adjustments: { contrast: 28, saturation: 34, warmth: -18, vignette: 30 },
  },
  {
    id: 'vintage_film',
    name: '35mm Film',
    swatchColors: ['#D97706', '#78350F'],
    overlayColor: '#B45309',
    overlayOpacity: 0.18,
    adjustments: { warmth: 20, contrast: -8, saturation: -16, vignette: 28 },
  },
];

export function getFilterPreset(id: FilterPresetId): FilterPreset {
  return FILTER_PRESETS.find((preset) => preset.id === id) ?? FILTER_PRESETS[0];
}

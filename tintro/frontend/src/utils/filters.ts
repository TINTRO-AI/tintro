import type { BlendMode, ImageFilters } from '../types/design';
import { DEFAULT_IMAGE_FILTERS } from '../types/design';
import type { VideoFilterId } from '../types/video';

export interface PhotoFilterPreset {
  id: string;
  name: string;
  swatch: string;
  filters: ImageFilters;
}

export const PHOTO_FILTER_PRESETS: PhotoFilterPreset[] = [
  {
    id: 'original',
    name: 'Original',
    swatch: 'linear-gradient(135deg, #e5e7eb, #cbd5e1)',
    filters: { ...DEFAULT_IMAGE_FILTERS },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    swatch: 'linear-gradient(135deg, #ff7eb3, #7866ed)',
    filters: {
      brightness: 108,
      contrast: 118,
      saturation: 145,
      sepia: 0,
      grayscale: 0,
      hueRotate: 0,
      blur: 0,
    },
  },
  {
    id: 'noir',
    name: 'B&W Noir',
    swatch: 'linear-gradient(135deg, #111827, #6b7280)',
    filters: {
      brightness: 102,
      contrast: 138,
      saturation: 0,
      sepia: 0,
      grayscale: 100,
      hueRotate: 0,
      blur: 0,
    },
  },
  {
    id: 'vintage',
    name: 'Vintage',
    swatch: 'linear-gradient(135deg, #d6a46f, #7c5838)',
    filters: {
      brightness: 104,
      contrast: 95,
      saturation: 82,
      sepia: 48,
      grayscale: 0,
      hueRotate: -6,
      blur: 0,
    },
  },
  {
    id: 'cinema',
    name: 'Cinema',
    swatch: 'linear-gradient(135deg, #0ea5e9, #f59e0b)',
    filters: {
      brightness: 98,
      contrast: 124,
      saturation: 112,
      sepia: 16,
      grayscale: 0,
      hueRotate: -12,
      blur: 0,
    },
  },
  {
    id: 'warm',
    name: 'Warm Glow',
    swatch: 'linear-gradient(135deg, #fb923c, #f43f5e)',
    filters: {
      brightness: 110,
      contrast: 105,
      saturation: 126,
      sepia: 28,
      grayscale: 0,
      hueRotate: 6,
      blur: 0,
    },
  },
  {
    id: 'cool',
    name: 'Cool Fade',
    swatch: 'linear-gradient(135deg, #38bdf8, #818cf8)',
    filters: {
      brightness: 106,
      contrast: 92,
      saturation: 86,
      sepia: 0,
      grayscale: 10,
      hueRotate: 22,
      blur: 0,
    },
  },
  {
    id: 'dramatic',
    name: 'Dramatic',
    swatch: 'linear-gradient(135deg, #1e1b4b, #9333ea)',
    filters: {
      brightness: 92,
      contrast: 145,
      saturation: 118,
      sepia: 8,
      grayscale: 12,
      hueRotate: -8,
      blur: 0,
    },
  },
];

export const BLEND_MODES: { value: BlendMode; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'difference', label: 'Difference' },
];

export function buildCssFilter(filters?: ImageFilters): string {
  const f = filters ?? DEFAULT_IMAGE_FILTERS;
  const parts: string[] = [];
  if (f.brightness !== 100) parts.push(`brightness(${f.brightness}%)`);
  if (f.contrast !== 100) parts.push(`contrast(${f.contrast}%)`);
  if (f.saturation !== 100) parts.push(`saturate(${f.saturation}%)`);
  if (f.sepia > 0) parts.push(`sepia(${f.sepia}%)`);
  if (f.grayscale > 0) parts.push(`grayscale(${f.grayscale}%)`);
  if (f.hueRotate !== 0) parts.push(`hue-rotate(${f.hueRotate}deg)`);
  if (f.blur > 0) parts.push(`blur(${f.blur}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export const VIDEO_FILTER_CSS: Record<
  VideoFilterId,
  { label: string; css: string; swatch: string }
> = {
  original: {
    label: 'Original',
    css: 'none',
    swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)',
  },
  vivid: {
    label: 'Vivid',
    css: 'brightness(108%) contrast(116%) saturate(142%)',
    swatch: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
  },
  cinema: {
    label: 'Cinema',
    css: 'brightness(96%) contrast(126%) saturate(112%) sepia(14%) hue-rotate(-10deg)',
    swatch: 'linear-gradient(135deg, #0284c7, #f59e0b)',
  },
  bw: {
    label: 'B&W',
    css: 'grayscale(100%) contrast(132%) brightness(102%)',
    swatch: 'linear-gradient(135deg, #0f172a, #64748b)',
  },
  warm: {
    label: 'Warm',
    css: 'brightness(108%) saturate(124%) sepia(28%)',
    swatch: 'linear-gradient(135deg, #fb923c, #f43f5e)',
  },
  retro: {
    label: 'Retro',
    css: 'contrast(94%) saturate(80%) sepia(52%) hue-rotate(-8deg)',
    swatch: 'linear-gradient(135deg, #d97706, #78350f)',
  },
};

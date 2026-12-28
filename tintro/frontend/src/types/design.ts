export type ElementType = 'text' | 'shape' | 'image';

export type ShapeKind =
  | 'rectangle'
  | 'rounded'
  | 'circle'
  | 'line'
  | 'triangle'
  | 'star'
  | 'diamond';

export type TextAlign = 'left' | 'center' | 'right';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'difference';

export type FontFamily = string;

export type FontSizeOption =
  | 12
  | 16
  | 20
  | 24
  | 28
  | 32
  | 40
  | 48
  | 56
  | 64
  | 72
  | 80
  | 96
  | 120;

export type TextTransformMode = 'none' | 'uppercase' | 'lowercase' | 'capitalize';
export type TextDecorationMode = 'none' | 'underline' | 'line-through';

export type EditorPanelId =
  | 'templates'
  | 'text'
  | 'elements'
  | 'adjust'
  | 'draw'
  | 'uploads'
  | 'background';

export type SaveStatus = 'saved' | 'saving' | 'error';

export type ResizeHandlePosition = 'nw' | 'ne' | 'sw' | 'se';

export interface ImageFilters {
  brightness: number; // 0-200 (%)
  contrast: number; // 0-200 (%)
  saturation: number; // 0-200 (%)
  sepia: number; // 0-100 (%)
  grayscale: number; // 0-100 (%)
  hueRotate: number; // -180 to 180 (deg)
  blur: number; // 0-20 (px)
  invert?: number; // 0-100 (%)
  vignette?: number; // 0-100 (%)
  temperature?: number; // -50 (cool) to 50 (warm)
  fade?: number; // 0-100 (%)
}

export const DEFAULT_IMAGE_FILTERS: ImageFilters = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  sepia: 0,
  grayscale: 0,
  hueRotate: 0,
  blur: 0,
  invert: 0,
  vignette: 0,
  temperature: 0,
  fade: 0,
};

export interface BaseCanvasElement {
  id: string;
  type: ElementType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  zIndex: number;
  locked: boolean;
  rotation?: number; // degrees (-180 to 180)
  visible?: boolean; // defaults to true
  blendMode?: BlendMode;
  shadow?: boolean;
  flipX?: boolean;
  flipY?: boolean;
}

export interface TextCanvasElement extends BaseCanvasElement {
  type: 'text';
  text: string;
  fontFamily: FontFamily;
  fontSize: number;
  fontWeight: '400' | '600' | '700';
  fontStyle: 'normal' | 'italic';
  color: string;
  textAlign: TextAlign;
  lineHeight: number;
  letterSpacing?: number; // px (-4 to 24)
  textTransform?: TextTransformMode;
  textDecoration?: TextDecorationMode;
  textBgEnabled?: boolean;
  textBgColor?: string;
  textStrokeWidth?: number; // px (0 to 8)
  textStrokeColor?: string;
}

export interface ShapeCanvasElement extends BaseCanvasElement {
  type: 'shape';
  shape: ShapeKind;
  color: string;
}

export interface ImageCanvasElement extends BaseCanvasElement {
  type: 'image';
  src: string;
  filters?: ImageFilters;
  filterPreset?: string;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  objectFit?: 'cover' | 'contain';
}

export type CanvasElement =
  | TextCanvasElement
  | ShapeCanvasElement
  | ImageCanvasElement;

export interface DesignSnapshot {
  name: string;
  background: string;
  elements: CanvasElement[];
}

export interface SavedDesignPayload extends DesignSnapshot {
  savedAt: string;
}

export type LandingTemplateCategory =
  | 'all'
  | 'portfolio'
  | 'presentation'
  | 'agency'
  | 'food'
  | 'love';

export interface LandingTemplateItem {
  id: string;
  title: string;
  category: Exclude<LandingTemplateCategory, 'all'>;
  badge: string;
  image: string;
  alt: string;
  subtitle: string;
  background: string;
}

export type HomeTemplateCategory =
  | 'all'
  | 'posters'
  | 'social'
  | 'presentations'
  | 'logos'
  | 'resumes';

export interface HomeTemplateItem {
  id: string;
  title: string;
  category: Exclude<HomeTemplateCategory, 'all'>;
  label: string;
  image: string;
  alt: string;
  starterId: string;
}

export type PresetCategory = 'all' | 'social' | 'poster' | 'business';

export type CanvasElementDraft =
  | Omit<TextCanvasElement, 'id'>
  | Omit<ShapeCanvasElement, 'id'>
  | Omit<ImageCanvasElement, 'id'>;

export interface StarterPreset {
  id: string;
  title: string;
  category: Exclude<PresetCategory, 'all'>;
  description: string;
  background: string;
  previewGradient: string;
  elements: CanvasElementDraft[];
}

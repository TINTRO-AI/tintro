export type ElementType = 'text' | 'shape' | 'image';

export type ShapeKind = 'rectangle' | 'circle' | 'line';

export type TextAlign = 'left' | 'center' | 'right';

export type FontFamily =
  | 'DM Sans'
  | 'Poppins'
  | 'Arial'
  | 'Georgia'
  | 'Playfair Display';

export type FontSizeOption = 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80;

export type EditorPanelId =
  | 'templates'
  | 'text'
  | 'elements'
  | 'uploads'
  | 'background';

export type SaveStatus = 'saved' | 'saving' | 'error';

export type ResizeHandlePosition = 'nw' | 'ne' | 'sw' | 'se';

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
}

export interface ShapeCanvasElement extends BaseCanvasElement {
  type: 'shape';
  shape: ShapeKind;
  color: string;
}

export interface ImageCanvasElement extends BaseCanvasElement {
  type: 'image';
  src: string;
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

export type CanvasElementDraft =
  | Omit<TextCanvasElement, 'id'>
  | Omit<ShapeCanvasElement, 'id'>
  | Omit<ImageCanvasElement, 'id'>;

export interface StarterPreset {
  id: string;
  title: string;
  description: string;
  background: string;
  previewGradient: string;
  elements: CanvasElementDraft[];
}

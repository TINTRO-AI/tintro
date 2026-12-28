import { makeAutoObservable, toJS } from 'mobx';
import { clonePresetElements } from '../data/templates';
import { createAutosaveStream } from '../streams/reactiveStreams';
import {
  DEFAULT_IMAGE_FILTERS,
  type BlendMode,
  type CanvasElement,
  type DesignSnapshot,
  type EditorPanelId,
  type FontFamily,
  type ImageCanvasElement,
  type ImageFilters,
  type SavedDesignPayload,
  type SaveStatus,
  type ShapeKind,
  type TextAlign,
  type TextCanvasElement,
} from '../types/design';
import { PHOTO_FILTER_PRESETS } from '../utils/filters';

const STORAGE_KEY = 'tintroStudioDesignV4_Suite';
const MAX_HISTORY = 60;

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 700;

function cloneElements(elements: CanvasElement[]): CanvasElement[] {
  return elements.map((el) => {
    const raw = toJS(el);
    if (raw.type === 'image' && raw.filters) {
      return { ...raw, filters: { ...raw.filters } };
    }
    return { ...raw };
  });
}

export class EditorStore {
  designName = 'Untitled design';
  background = '#f3efff';
  showGrid = false;
  zoom = 70;
  activePanel: EditorPanelId = 'templates';
  mobilePanelOpen = false;
  elements: CanvasElement[] = [];
  selectedId: string | null = null;
  editingTextId: string | null = null;
  shapeColor = '#8b78f6';
  brushActive = false;
  brushColor = '#7866ed';
  brushSize = 10;
  saveStatus: SaveStatus = 'saved';
  toastMessage: string | null = null;

  history: DesignSnapshot[] = [];
  historyIndex = -1;

  private autosaveStream: { trigger: () => void; dispose: () => void };
  private toastTimer: number | null = null;
  private idCounter = 0;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
    this.autosaveStream = createAutosaveStream(() => this.saveNow(false), 650);
    const restored = this.loadFromStorage();
    if (!restored) {
      this.applyPreset('creative-portfolio', false);
    } else {
      this.pushSnapshot(false);
    }
  }

  private nextId(prefix = 'el'): string {
    this.idCounter += 1;
    return `${prefix}-${Date.now()}-${this.idCounter}`;
  }

  get selectedElement(): CanvasElement | null {
    if (!this.selectedId) return null;
    return this.elements.find((el) => el.id === this.selectedId) ?? null;
  }

  get selectedTextElement(): TextCanvasElement | null {
    const el = this.selectedElement;
    return el && el.type === 'text' ? el : null;
  }

  get selectedImageElement(): ImageCanvasElement | null {
    const el = this.selectedElement;
    return el && el.type === 'image' ? el : null;
  }

  get sortedLayersDescending(): CanvasElement[] {
    return [...this.elements].sort((a, b) => b.zIndex - a.zIndex);
  }

  get canUndo(): boolean {
    return this.historyIndex > 0;
  }

  get canRedo(): boolean {
    return this.historyIndex < this.history.length - 1;
  }

  get maxZIndex(): number {
    return this.elements.reduce((max, el) => Math.max(max, el.zIndex), 0);
  }

  get minZIndex(): number {
    return this.elements.reduce(
      (min, el) => Math.min(min, el.zIndex),
      this.elements.length ? this.elements[0].zIndex : 1,
    );
  }

  showToast(message: string): void {
    this.toastMessage = message;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.clearToast();
    }, 2200);
  }

  clearToast(): void {
    this.toastMessage = null;
    this.toastTimer = null;
  }

  setPanel(panel: EditorPanelId): void {
    this.activePanel = panel;
    this.brushActive = panel === 'draw';
    if (panel === 'adjust' && !this.selectedImageElement) {
      const firstImg = [...this.elements]
        .sort((a, b) => b.zIndex - a.zIndex)
        .find((el) => el.type === 'image');
      if (firstImg) {
        this.selectedId = firstImg.id;
      }
    }
    if (window.innerWidth <= 760) {
      this.mobilePanelOpen = true;
    }
  }

  setBrushColor(color: string): void {
    this.brushColor = color;
  }

  setBrushSize(size: number): void {
    this.brushSize = Math.max(2, Math.min(48, size));
  }

  setBrushActive(active: boolean): void {
    this.brushActive = active;
  }

  closeMobilePanel(): void {
    this.mobilePanelOpen = false;
  }

  setZoom(value: number): void {
    this.zoom = Math.max(50, Math.min(120, Math.round(value)));
  }

  zoomIn(): void {
    this.setZoom(this.zoom + 10);
  }

  zoomOut(): void {
    this.setZoom(this.zoom - 10);
  }

  toggleGrid(checked: boolean): void {
    this.showGrid = checked;
  }

  setDesignName(name: string, commit = false): void {
    this.designName = name;
    this.scheduleSave();
    if (commit) {
      this.pushSnapshot();
    }
  }

  setBackground(color: string, commit = true): void {
    this.background = color;
    this.scheduleSave();
    if (commit) {
      this.pushSnapshot();
    }
  }

  setShapeColor(color: string): void {
    this.shapeColor = color;
    const el = this.selectedElement;
    if (el && el.type === 'shape') {
      el.color = color;
      this.pushSnapshot();
    }
  }

  selectElement(id: string | null): void {
    if (this.selectedId !== id) {
      this.editingTextId = null;
    }
    this.selectedId = id;
  }

  startEditingText(id: string): void {
    const el = this.elements.find((item) => item.id === id);
    if (!el || el.type !== 'text' || el.locked) return;
    this.selectedId = id;
    this.editingTextId = id;
  }

  finishEditingText(id: string, nextText: string): void {
    const el = this.elements.find((item) => item.id === id);
    if (el && el.type === 'text') {
      el.text = nextText;
      this.pushSnapshot();
    }
    if (this.editingTextId === id) {
      this.editingTextId = null;
    }
  }

  addText(kind: 'heading' | 'subheading' | 'body'): void {
    const presets = {
      heading: {
        text: 'Your big idea starts here',
        fontSize: 48,
        fontWeight: '700' as const,
        width: 620,
        height: 110,
        label: 'Heading',
        y: 230,
      },
      subheading: {
        text: 'Add a little more detail to your design',
        fontSize: 28,
        fontWeight: '600' as const,
        width: 570,
        height: 82,
        label: 'Subheading',
        y: 290,
      },
      body: {
        text: 'Write something wonderful…',
        fontSize: 20,
        fontWeight: '400' as const,
        width: 520,
        height: 92,
        label: 'Body text',
        y: 340,
      },
    };
    const cfg = presets[kind];
    const element: TextCanvasElement = {
      id: this.nextId('txt'),
      type: 'text',
      label: cfg.label,
      text: cfg.text,
      x: 230,
      y: cfg.y,
      width: cfg.width,
      height: cfg.height,
      opacity: 1,
      zIndex: this.maxZIndex + 1,
      locked: false,
      visible: true,
      rotation: 0,
      blendMode: 'normal',
      fontFamily: 'DM Sans',
      fontSize: cfg.fontSize,
      fontWeight: cfg.fontWeight,
      fontStyle: 'normal',
      color: '#25243a',
      textAlign: 'left',
      lineHeight: 1.2,
    };
    this.elements.push(element);
    this.selectedId = element.id;
    this.pushSnapshot();
  }

  addShape(shape: ShapeKind): void {
    const dims: Record<ShapeKind, { width: number; height: number; label: string }> = {
      rectangle: { width: 180, height: 130, label: 'Rectangle' },
      rounded: { width: 200, height: 130, label: 'Rounded Card' },
      circle: { width: 150, height: 150, label: 'Circle' },
      line: { width: 220, height: 6, label: 'Line' },
      triangle: { width: 150, height: 140, label: 'Triangle' },
      star: { width: 140, height: 140, label: 'Star' },
      diamond: { width: 140, height: 140, label: 'Diamond' },
    };
    const cfg = dims[shape];
    const element: CanvasElement = {
      id: this.nextId('shp'),
      type: 'shape',
      shape,
      label: cfg.label,
      color: this.shapeColor,
      x: 380,
      y: 250,
      width: cfg.width,
      height: cfg.height,
      opacity: 1,
      zIndex: this.maxZIndex + 1,
      locked: false,
      visible: true,
      rotation: 0,
      blendMode: 'normal',
    };
    this.elements.push(element);
    this.selectedId = element.id;
    this.pushSnapshot();
  }

  addImage(label: string, src: string, options?: { x?: number; y?: number; width?: number; height?: number; borderRadius?: number }): void {
    const element: ImageCanvasElement = {
      id: this.nextId('img'),
      type: 'image',
      label,
      src,
      x: options?.x ?? 360,
      y: options?.y ?? 230,
      width: options?.width ?? 360,
      height: options?.height ?? 240,
      opacity: 1,
      zIndex: this.maxZIndex + 1,
      locked: false,
      visible: true,
      rotation: 0,
      blendMode: 'normal',
      borderRadius: options?.borderRadius ?? 10,
      filters: { ...DEFAULT_IMAGE_FILTERS },
      filterPreset: 'original',
    };
    this.elements.push(element);
    this.selectedId = element.id;
    this.pushSnapshot();
    this.showToast(`Added "${label}"`);
  }

  updateImageFilters(patch: Partial<ImageFilters>, commit = false): void {
    const el = this.selectedImageElement;
    if (!el) return;
    el.filters = { ...DEFAULT_IMAGE_FILTERS, ...(el.filters ?? {}), ...patch };
    el.filterPreset = 'custom';
    if (commit) this.pushSnapshot();
    else this.scheduleSave();
  }

  applyFilterPreset(presetId: string): void {
    const el = this.selectedImageElement;
    if (!el) {
      this.showToast('Select an image layer first.');
      return;
    }
    const preset = PHOTO_FILTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    el.filters = { ...DEFAULT_IMAGE_FILTERS, ...preset.filters };
    el.filterPreset = preset.id;
    this.pushSnapshot();
    this.showToast(`Applied ${preset.name} filter`);
  }

  resetImageFilters(): void {
    const el = this.selectedImageElement;
    if (!el) return;
    el.filters = { ...DEFAULT_IMAGE_FILTERS };
    el.filterPreset = 'original';
    el.borderRadius = 10;
    el.borderWidth = 0;
    el.borderColor = '#ffffff';
    el.objectFit = 'cover';
    el.rotation = 0;
    el.flipX = false;
    el.flipY = false;
    el.blendMode = 'normal';
    el.shadow = false;
    this.pushSnapshot();
    this.showToast('Image adjustments reset');
  }

  setBorderRadius(radius: number, commit = false): void {
    const el = this.selectedImageElement;
    if (!el) return;
    el.borderRadius = Math.max(0, Math.min(180, radius));
    if (commit) this.pushSnapshot();
    else this.scheduleSave();
  }

  setImageBorder(
    patch: { borderWidth?: number; borderColor?: string },
    commit = false,
  ): void {
    const el = this.selectedImageElement;
    if (!el) return;
    if (patch.borderWidth !== undefined) {
      el.borderWidth = Math.max(0, Math.min(30, patch.borderWidth));
    }
    if (patch.borderColor !== undefined) {
      el.borderColor = patch.borderColor;
    }
    if (commit) this.pushSnapshot();
    else this.scheduleSave();
  }

  setImageObjectFit(fit: 'cover' | 'contain'): void {
    const el = this.selectedImageElement;
    if (!el) return;
    el.objectFit = fit;
    this.pushSnapshot();
  }

  centerSelected(): void {
    const el = this.selectedElement;
    if (!el || el.locked) return;
    el.x = Math.round((CANVAS_WIDTH - el.width) / 2);
    el.y = Math.round((CANVAS_HEIGHT - el.height) / 2);
    this.pushSnapshot();
    this.showToast('Centered on canvas');
  }

  fitSelectedImageToCanvas(): void {
    const el = this.selectedImageElement;
    if (!el || el.locked) return;
    el.x = 0;
    el.y = 0;
    el.width = CANVAS_WIDTH;
    el.height = CANVAS_HEIGHT;
    el.borderRadius = 0;
    el.rotation = 0;
    this.pushSnapshot();
    this.showToast('Fitted photo to canvas');
  }

  rotateSelectedBy(deltaDeg: number): void {
    const el = this.selectedElement;
    if (!el) return;
    let next = (el.rotation ?? 0) + deltaDeg;
    while (next > 180) next -= 360;
    while (next < -180) next += 360;
    el.rotation = Math.round(next);
    this.pushSnapshot();
  }

  setRotation(degrees: number, commit = false): void {
    const el = this.selectedElement;
    if (!el) return;
    el.rotation = Math.max(-180, Math.min(180, degrees));
    if (commit) this.pushSnapshot();
    else this.scheduleSave();
  }

  setBlendMode(mode: BlendMode): void {
    const el = this.selectedElement;
    if (!el) return;
    el.blendMode = mode;
    this.pushSnapshot();
  }

  toggleShadow(): void {
    const el = this.selectedElement;
    if (!el) return;
    el.shadow = !el.shadow;
    this.pushSnapshot();
  }

  toggleFlipX(): void {
    const el = this.selectedElement;
    if (!el) return;
    el.flipX = !el.flipX;
    this.pushSnapshot();
  }

  toggleFlipY(): void {
    const el = this.selectedElement;
    if (!el) return;
    el.flipY = !el.flipY;
    this.pushSnapshot();
  }

  toggleVisibility(id: string): void {
    const el = this.elements.find((item) => item.id === id);
    if (!el) return;
    el.visible = el.visible === false ? true : false;
    this.pushSnapshot();
  }

  duplicateSelected(): void {
    const el = this.selectedElement;
    if (!el) {
      this.showToast('Select an element first.');
      return;
    }
    const raw = toJS(el);
    const copy: CanvasElement = {
      ...raw,
      id: this.nextId(raw.type === 'text' ? 'txt' : raw.type === 'image' ? 'img' : 'shp'),
      label: `${raw.label} Copy`,
      x: Math.min(CANVAS_WIDTH - raw.width, raw.x + 28),
      y: Math.min(CANVAS_HEIGHT - raw.height, raw.y + 28),
      zIndex: this.maxZIndex + 1,
      locked: false,
      ...(raw.type === 'image' && raw.filters ? { filters: { ...raw.filters } } : {}),
    } as CanvasElement;
    this.elements.push(copy);
    this.selectedId = copy.id;
    this.pushSnapshot();
    this.showToast('Layer duplicated');
  }

  updateElementBounds(
    id: string,
    bounds: { x: number; y: number; width: number; height: number },
    commit = false,
  ): void {
    const el = this.elements.find((item) => item.id === id);
    if (!el || el.locked) return;
    el.x = bounds.x;
    el.y = bounds.y;
    el.width = bounds.width;
    el.height = bounds.height;
    if (commit) {
      this.pushSnapshot();
    }
  }

  updateTextStyle(
    patch: Partial<{
      fontFamily: FontFamily;
      fontSize: number;
      fontWeight: '400' | '600' | '700';
      fontStyle: 'normal' | 'italic';
      color: string;
      textAlign: TextAlign;
      lineHeight: number;
      letterSpacing: number;
      textTransform: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
      textDecoration: 'none' | 'underline' | 'line-through';
      textBgEnabled: boolean;
      textBgColor: string;
      textStrokeWidth: number;
      textStrokeColor: string;
    }>,
    commit = true,
  ): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    Object.assign(el, patch);
    if (commit) {
      this.pushSnapshot();
    } else {
      this.scheduleSave();
    }
  }

  toggleBold(): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    el.fontWeight = el.fontWeight === '700' ? '400' : '700';
    this.pushSnapshot();
  }

  toggleItalic(): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    el.fontStyle = el.fontStyle === 'italic' ? 'normal' : 'italic';
    this.pushSnapshot();
  }

  toggleUnderline(): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    el.textDecoration = el.textDecoration === 'underline' ? 'none' : 'underline';
    this.pushSnapshot();
  }

  toggleStrikethrough(): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    el.textDecoration =
      el.textDecoration === 'line-through' ? 'none' : 'line-through';
    this.pushSnapshot();
  }

  toggleUppercase(): void {
    const el = this.selectedTextElement;
    if (!el) {
      this.showToast('Select a text layer first.');
      return;
    }
    el.textTransform =
      el.textTransform === 'uppercase' ? 'none' : 'uppercase';
    this.pushSnapshot();
  }

  setOpacity(valuePercent: number, commit = false): void {
    const el = this.selectedElement;
    if (!el) return;
    el.opacity = Math.max(0.1, Math.min(1, valuePercent / 100));
    if (commit) {
      this.pushSnapshot();
    } else {
      this.scheduleSave();
    }
  }

  setLocked(locked: boolean): void {
    const el = this.selectedElement;
    if (!el) return;
    el.locked = locked;
    if (locked && this.editingTextId === el.id) {
      this.editingTextId = null;
    }
    this.pushSnapshot();
  }

  bringForward(): void {
    const el = this.selectedElement;
    if (!el) {
      this.showToast('Select a layer first.');
      return;
    }
    el.zIndex = this.maxZIndex + 1;
    this.pushSnapshot();
  }

  sendBackward(): void {
    const el = this.selectedElement;
    if (!el) {
      this.showToast('Select a layer first.');
      return;
    }
    el.zIndex = Math.max(0, this.minZIndex - 1);
    this.pushSnapshot();
  }

  deleteSelected(): void {
    if (!this.selectedId) {
      this.showToast('Select an element first.');
      return;
    }
    this.elements = this.elements.filter((el) => el.id !== this.selectedId);
    this.selectedId = null;
    this.editingTextId = null;
    this.pushSnapshot();
    this.showToast('Element deleted');
  }

  clearCanvas(): void {
    if (!this.elements.length) {
      this.showToast('The canvas is already empty.');
      return;
    }
    this.elements = [];
    this.selectedId = null;
    this.editingTextId = null;
    this.pushSnapshot();
    this.showToast('Canvas cleared');
  }

  applyPreset(presetId: string, notify = true): boolean {
    const loaded = clonePresetElements(presetId);
    if (!loaded) return false;
    this.designName = loaded.title;
    this.background = loaded.background;
    this.elements = loaded.elements;
    this.selectedId = null;
    this.editingTextId = null;
    this.pushSnapshot(notify);
    if (notify) {
      this.showToast(`Loaded "${loaded.title}" template`);
    }
    return true;
  }

  commitSnapshot(): void {
    this.pushSnapshot(true);
  }

  private pushSnapshot(schedulePersistence = true): void {
    const snapshot: DesignSnapshot = {
      name: this.designName.trim() || 'Untitled design',
      background: this.background,
      elements: cloneElements(this.elements),
    };
    const serialized = JSON.stringify(snapshot);
    const current = this.history[this.historyIndex];
    if (current && JSON.stringify(current) === serialized) return;

    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snapshot);
    if (this.history.length > MAX_HISTORY) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
    if (schedulePersistence) {
      this.scheduleSave();
    }
  }

  undo(): void {
    if (!this.canUndo) return;
    this.restoreSnapshot(this.historyIndex - 1);
  }

  redo(): void {
    if (!this.canRedo) return;
    this.restoreSnapshot(this.historyIndex + 1);
  }

  private restoreSnapshot(index: number): void {
    const snap = this.history[index];
    if (!snap) return;
    this.designName = snap.name;
    this.background = snap.background;
    this.elements = cloneElements(snap.elements);
    this.selectedId = null;
    this.editingTextId = null;
    this.historyIndex = index;
    this.scheduleSave();
  }

  scheduleSave(): void {
    this.saveStatus = 'saving';
    this.autosaveStream.trigger();
  }

  saveNow(toast = true): void {
    try {
      const payload: SavedDesignPayload = {
        name: this.designName.trim() || 'Untitled design',
        background: this.background,
        elements: cloneElements(this.elements),
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.saveStatus = 'saved';
      if (toast) {
        this.showToast('Design saved in this browser');
      }
    } catch {
      this.saveStatus = 'error';
      this.showToast('Storage is full. Try using smaller images.');
    }
  }

  private loadFromStorage(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<SavedDesignPayload>;
      if (!Array.isArray(parsed.elements)) return false;
      this.designName = parsed.name || 'Untitled design';
      this.background = parsed.background || '#ffffff';
      this.elements = parsed.elements;
      this.saveStatus = 'saved';
      return true;
    } catch {
      return false;
    }
  }

  dispose(): void {
    this.autosaveStream.dispose();
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
  }
}

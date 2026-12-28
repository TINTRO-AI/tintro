import { makeAutoObservable, toJS } from 'mobx';
import { clonePresetElements } from '../data/templates';
import { createAutosaveStream } from '../streams/reactiveStreams';
import type {
  CanvasElement,
  DesignSnapshot,
  EditorPanelId,
  FontFamily,
  SavedDesignPayload,
  SaveStatus,
  ShapeKind,
  TextAlign,
  TextCanvasElement,
} from '../types/design';

const STORAGE_KEY = 'tintroStudioDesignV3_TS';
const MAX_HISTORY = 60;

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 700;

function cloneElements(elements: CanvasElement[]): CanvasElement[] {
  return elements.map((el) => ({ ...toJS(el) }));
}

export class EditorStore {
  designName = 'Untitled design';
  background = '#ffffff';
  showGrid = false;
  zoom = 80;
  activePanel: EditorPanelId = 'templates';
  mobilePanelOpen = false;
  elements: CanvasElement[] = [];
  selectedId: string | null = null;
  editingTextId: string | null = null;
  shapeColor = '#8b78f6';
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
      // Seed the studio with Tintro's Creative Showcase starter so first impression shines.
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
    if (window.innerWidth <= 760) {
      this.mobilePanelOpen = true;
    }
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
    const dimensions =
      shape === 'circle'
        ? { width: 150, height: 150, label: 'Circle' }
        : shape === 'line'
          ? { width: 220, height: 6, label: 'Line' }
          : { width: 180, height: 130, label: 'Rectangle' };

    const element: CanvasElement = {
      id: this.nextId('shp'),
      type: 'shape',
      shape,
      label: dimensions.label,
      color: this.shapeColor,
      x: 380,
      y: 250,
      width: dimensions.width,
      height: dimensions.height,
      opacity: 1,
      zIndex: this.maxZIndex + 1,
      locked: false,
    };
    this.elements.push(element);
    this.selectedId = element.id;
    this.pushSnapshot();
  }

  addImage(label: string, src: string): void {
    const element: CanvasElement = {
      id: this.nextId('img'),
      type: 'image',
      label,
      src,
      x: 360,
      y: 230,
      width: 360,
      height: 240,
      opacity: 1,
      zIndex: this.maxZIndex + 1,
      locked: false,
    };
    this.elements.push(element);
    this.selectedId = element.id;
    this.pushSnapshot();
    this.showToast('Image added to your canvas');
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
      color: string;
      textAlign: TextAlign;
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

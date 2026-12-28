import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Brush,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  GripHorizontal,
  Image as ImageIcon,
  Italic,
  LayoutGrid,
  LoaderCircle,
  Lock,
  Minus,
  MousePointer2,
  PaintBucket,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  X,
  Crosshair,
  Maximize2,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { CanvasElementView } from '../components/CanvasElementView';
import {
  FONT_CATEGORIES,
  FONT_OPTIONS,
  getFontCssFamily,
  type FontCategory,
} from '../data/fonts';
import { BACKGROUND_SWATCHES, STARTER_PRESETS } from '../data/templates';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../stores/EditorStore';
import { useStores } from '../stores/RootStore';
import {
  DEFAULT_IMAGE_FILTERS,
  type BlendMode,
  type CanvasElement,
  type EditorPanelId,
  type FontFamily,
  type PresetCategory,
  type ResizeHandlePosition,
} from '../types/design';
import { exportDesignToDataUrl } from '../utils/canvasExport';
import { BLEND_MODES, PHOTO_FILTER_PRESETS } from '../utils/filters';
import styles from './StudioPage.module.css';

interface InteractionState {
  mode: 'drag' | 'resize';
  id: string;
  handle?: ResizeHandlePosition;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  scale: number;
  moved: boolean;
}

const FONT_GROUPS: Exclude<FontCategory, 'All'>[] = [
  'Sans',
  'Display',
  'Serif',
  'Handwriting',
  'Retro & Mono',
];

const RAIL_TOOLS: { id: EditorPanelId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'templates', label: 'Design', icon: LayoutGrid },
  { id: 'adjust', label: 'Photo', icon: SlidersHorizontal },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'elements', label: 'Shapes', icon: Shapes },
  { id: 'draw', label: 'Brush', icon: Brush },
  { id: 'uploads', label: 'Uploads', icon: CloudUpload },
  { id: 'background', label: 'BG', icon: PaintBucket },
];

const PANEL_TITLES: Record<EditorPanelId, string> = {
  templates: 'Templates & Design',
  adjust: 'Photo Editor',
  text: 'Add Text',
  elements: 'Shapes & Vectors',
  draw: 'Freehand Brush',
  uploads: 'Uploads',
  background: 'Background',
};

const PRESET_CATEGORIES: { value: PresetCategory; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'poster', label: 'Poster' },
  { value: 'social', label: 'Social' },
  { value: 'business', label: 'Business' },
];

const BRUSH_SWATCHES = [
  '#7866ed',
  '#ff7eb3',
  '#facc15',
  '#10b981',
  '#0ea5e9',
  '#f43f5e',
  '#ffffff',
  '#111827',
];

export const StudioPage = observer(function StudioPage() {
  const { editorStore, videoStore } = useStores();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const brushCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const brushDrawingRef = useRef(false);
  const brushHasStrokesRef = useRef(false);
  const interactionRef = useRef<InteractionState | null>(null);
  const [exporting, setExporting] = useState(false);
  const [presetCategory, setPresetCategory] = useState<PresetCategory>('all');
  const [fontCategory, setFontCategory] = useState<FontCategory>('All');
  const [fontSearch, setFontSearch] = useState('');
  const [hasBrushStrokes, setHasBrushStrokes] = useState(false);

  // Load requested template or panel from query params (?template=...&panel=adjust).
  useEffect(() => {
    const requestedTemplate = searchParams.get('template');
    const requestedPanel = searchParams.get('panel') as EditorPanelId | null;
    let changed = false;

    if (requestedTemplate) {
      editorStore.applyPreset(requestedTemplate, true);
      searchParams.delete('template');
      changed = true;
    }
    if (
      requestedPanel &&
      ['templates', 'text', 'elements', 'adjust', 'draw', 'uploads', 'background'].includes(
        requestedPanel,
      )
    ) {
      editorStore.setPanel(requestedPanel);
      searchParams.delete('panel');
      changed = true;
    }
    if (changed) {
      setSearchParams(searchParams, { replace: true });
    }
  }, [editorStore, searchParams, setSearchParams]);

  // Fit initial canvas zoom smoothly to available stage space.
  useEffect(() => {
    const node = stageScrollRef.current;
    if (!node) return;
    const availWidth = Math.max(420, node.clientWidth - 64);
    const availHeight = Math.max(320, node.clientHeight - 56);
    const fitScale = Math.min(availWidth / CANVAS_WIDTH, availHeight / CANVAS_HEIGHT);
    const fitPercent = Math.max(50, Math.min(90, Math.floor((fitScale * 100) / 5) * 5));
    editorStore.setZoom(fitPercent);
  }, [editorStore]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target?.matches('input, textarea, select, [contenteditable="true"]'),
      );
      const key = event.key.toLowerCase();

      if ((event.ctrlKey || event.metaKey) && key === 's') {
        event.preventDefault();
        editorStore.saveNow(true);
      } else if ((event.ctrlKey || event.metaKey) && key === 'z' && !typing) {
        event.preventDefault();
        editorStore.undo();
      } else if ((event.ctrlKey || event.metaKey) && key === 'y' && !typing) {
        event.preventDefault();
        editorStore.redo();
      } else if ((event.ctrlKey || event.metaKey) && key === 'd' && !typing && editorStore.selectedId) {
        event.preventDefault();
        editorStore.duplicateSelected();
      } else if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        !typing &&
        editorStore.selectedId
      ) {
        event.preventDefault();
        editorStore.deleteSelected();
      } else if (event.key === 'Escape') {
        editorStore.selectElement(null);
        editorStore.closeMobilePanel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorStore]);

  // Pointer drag & resize loop.
  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const state = interactionRef.current;
      if (!state) return;
      const dx = (event.clientX - state.startX) / state.scale;
      const dy = (event.clientY - state.startY) / state.scale;

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        state.moved = true;
      }

      if (state.mode === 'drag') {
        const nextX = Math.max(-120, Math.min(CANVAS_WIDTH - 40, state.origX + dx));
        const nextY = Math.max(-120, Math.min(CANVAS_HEIGHT - 40, state.origY + dy));
        editorStore.updateElementBounds(
          state.id,
          {
            x: Math.round(nextX),
            y: Math.round(nextY),
            width: state.origW,
            height: state.origH,
          },
          false,
        );
      } else if (state.mode === 'resize' && state.handle) {
        let left = state.origX;
        let top = state.origY;
        let width = state.origW;
        let height = state.origH;

        if (state.handle.includes('e')) {
          width = Math.max(25, state.origW + dx);
        }
        if (state.handle.includes('s')) {
          height = Math.max(12, state.origH + dy);
        }
        if (state.handle.includes('w')) {
          width = Math.max(25, state.origW - dx);
          left = state.origX + (state.origW - width);
        }
        if (state.handle.includes('n')) {
          height = Math.max(12, state.origH - dy);
          top = state.origY + (state.origH - height);
        }

        editorStore.updateElementBounds(
          state.id,
          {
            x: Math.round(left),
            y: Math.round(top),
            width: Math.round(width),
            height: Math.round(height),
          },
          false,
        );
      }
    };

    const onPointerUp = () => {
      const state = interactionRef.current;
      if (state?.moved) {
        editorStore.commitSnapshot();
      }
      interactionRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [editorStore]);

  const handleStartDrag = (
    event: ReactPointerEvent<HTMLElement>,
    element: CanvasElement,
  ) => {
    event.stopPropagation();
    editorStore.selectElement(element.id);
    if (element.locked || event.button !== 0 || editorStore.brushActive) return;

    event.preventDefault();
    interactionRef.current = {
      mode: 'drag',
      id: element.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: element.x,
      origY: element.y,
      origW: element.width,
      origH: element.height,
      scale: editorStore.zoom / 100,
      moved: false,
    };
  };

  const handleStartResize = (
    event: ReactPointerEvent<HTMLSpanElement>,
    element: CanvasElement,
    handle: ResizeHandlePosition,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    if (element.locked || editorStore.brushActive) return;

    interactionRef.current = {
      mode: 'resize',
      id: element.id,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      origX: element.x,
      origY: element.y,
      origW: element.width,
      origH: element.height,
      scale: editorStore.zoom / 100,
      moved: false,
    };
  };

  const handleUploadImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      editorStore.showToast('Please choose an image file.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      editorStore.showToast('Please choose an image smaller than 5 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editorStore.addImage(file.name, reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  // Freehand brush helpers.
  const getBrushCoords = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = brushCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const handleBrushDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = brushCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getBrushCoords(event);
    ctx.strokeStyle = editorStore.brushColor;
    ctx.lineWidth = editorStore.brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
    brushDrawingRef.current = true;
    brushHasStrokesRef.current = true;
    setHasBrushStrokes(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleBrushMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!brushDrawingRef.current) return;
    const ctx = brushCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getBrushCoords(event);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleBrushUp = () => {
    brushDrawingRef.current = false;
  };

  const clearBrushCanvas = () => {
    const ctx = brushCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    brushHasStrokesRef.current = false;
    setHasBrushStrokes(false);
  };

  const saveBrushAsLayer = () => {
    const canvas = brushCanvasRef.current;
    if (!canvas || !brushHasStrokesRef.current) {
      editorStore.showToast('Paint something on the canvas first.');
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    editorStore.addImage('Brush Stroke', dataUrl, {
      x: 0,
      y: 0,
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      borderRadius: 0,
    });
    clearBrushCanvas();
    editorStore.setPanel('templates');
  };

  const handleDownload = async () => {
    if (exporting) return;
    setExporting(true);
    editorStore.selectElement(null);

    try {
      const dataUrl = await exportDesignToDataUrl({
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        scale: 2,
        background: editorStore.background,
        elements: editorStore.elements,
        format: 'image/png',
      });
      const link = document.createElement('a');
      const safeName =
        editorStore.designName.trim().replace(/[^a-z0-9-_]+/gi, '-') ||
        'tintro-design';
      link.download = `${safeName}.png`;
      link.href = dataUrl;
      link.click();
      editorStore.showToast('HD 2x PNG exported (with filters & effects)');
    } catch {
      editorStore.showToast('Could not export this design.');
    } finally {
      setExporting(false);
    }
  };

  const handleSendToVideo = async () => {
    if (exporting) return;
    setExporting(true);
    editorStore.selectElement(null);

    try {
      const dataUrl = await exportDesignToDataUrl({
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        scale: 1,
        background: editorStore.background,
        elements: editorStore.elements,
        format: 'image/png',
      });
      videoStore.addMediaClip(
        'image',
        editorStore.designName.trim() || 'Studio Scene',
        dataUrl,
        4,
      );
      navigate('/video');
    } catch {
      editorStore.showToast('Could not send design to Video Maker.');
    } finally {
      setExporting(false);
    }
  };

  const filteredPresets = useMemo(() => {
    if (presetCategory === 'all') return STARTER_PRESETS;
    return STARTER_PRESETS.filter((p) => p.category === presetCategory);
  }, [presetCategory]);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return FONT_OPTIONS.filter((font) => {
      const catOk = fontCategory === 'All' || font.category === fontCategory;
      const queryOk =
        !q ||
        font.name.toLowerCase().includes(q) ||
        font.category.toLowerCase().includes(q) ||
        (font.badge?.toLowerCase().includes(q) ?? false);
      return catOk && queryOk;
    });
  }, [fontCategory, fontSearch]);

  const selected = editorStore.selectedElement;
  const selectedText = editorStore.selectedTextElement;
  const selectedImage = editorStore.selectedImageElement;
  const imageFilters = selectedImage?.filters ?? DEFAULT_IMAGE_FILTERS;
  const scaleFactor = editorStore.zoom / 100;

  return (
    <div className={styles.editorShell}>
      <header className={styles.topbar}>
        <Link to="/home" className={styles.brand} aria-label="Tintro home">
          <BrandMark size={34} iconSize={17} borderRadius={10} />
          <span>Tintro</span>
        </Link>

        <nav className={styles.modeSwitcher} aria-label="Creative Suite mode">
          <button
            type="button"
            className={`${styles.modeLink} ${
              editorStore.activePanel !== 'adjust' ? styles.modeLinkActive : ''
            }`}
            onClick={() => editorStore.setPanel('templates')}
          >
            <Sparkles size={13} />
            Design Studio
          </button>
          <button
            type="button"
            className={`${styles.modeLink} ${
              editorStore.activePanel === 'adjust' ? styles.modeLinkActive : ''
            }`}
            onClick={() => editorStore.setPanel('adjust')}
          >
            <SlidersHorizontal size={13} />
            Photo Editor
          </button>
          <Link to="/video" className={styles.modeLink}>
            <Film size={13} />
            Video Maker
          </Link>
        </nav>

        <div className={styles.documentTitle}>
          <input
            type="text"
            value={editorStore.designName}
            onChange={(e) => editorStore.setDesignName(e.target.value, false)}
            onBlur={(e) => editorStore.setDesignName(e.target.value, true)}
            aria-label="Design name"
          />
          <span
            className={`${styles.saveStatus} ${
              editorStore.saveStatus === 'saved'
                ? styles.saveStatusSaved
                : editorStore.saveStatus === 'error'
                  ? styles.saveStatusError
                  : ''
            }`}
          >
            {editorStore.saveStatus === 'saving' ? (
              <>
                <LoaderCircle size={13} className={styles.spin} /> Saving…
              </>
            ) : editorStore.saveStatus === 'error' ? (
              'Could not save'
            ) : (
              <>
                <CheckCircle2 size={14} /> Saved locally
              </>
            )}
          </span>
        </div>

        <div className={styles.topActions}>
          <button
            className={`${styles.button} ${styles.buttonQuiet}`}
            type="button"
            disabled={exporting}
            title="Add this design as a scene in Video Maker"
            onClick={handleSendToVideo}
          >
            <Film size={15} />
            <span>To Video</span>
          </button>
          <button
            className={`${styles.button} ${styles.buttonQuiet}`}
            type="button"
            onClick={() => editorStore.saveNow(true)}
          >
            <Save size={15} />
            <span>Save</span>
          </button>
          <button
            className={`${styles.button} ${styles.buttonPrimary}`}
            type="button"
            disabled={exporting}
            onClick={handleDownload}
          >
            {exporting ? (
              <>
                <LoaderCircle size={15} className={styles.spin} />
                <span>Exporting</span>
              </>
            ) : (
              <>
                <Download size={15} />
                <span>Export PNG</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className={styles.editorToolbar}>
        <span className={styles.toolbarLabel}>TEXT</span>

        <select
          className={styles.fontSelect}
          aria-label="Font family"
          style={{
            fontFamily: getFontCssFamily(selectedText?.fontFamily ?? 'DM Sans'),
          }}
          value={selectedText?.fontFamily ?? 'DM Sans'}
          onChange={(e) =>
            editorStore.updateTextStyle({ fontFamily: e.target.value as FontFamily })
          }
        >
          {FONT_GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {FONT_OPTIONS.filter((f) => f.category === group).map((font) => (
                <option
                  key={font.name}
                  value={font.name}
                  style={{ fontFamily: getFontCssFamily(font.name) }}
                >
                  {font.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <div className={styles.sizeStepper} aria-label="Font size">
          <button
            type="button"
            title="Decrease font size"
            onClick={() =>
              editorStore.updateTextStyle({
                fontSize: Math.max(10, (selectedText?.fontSize ?? 32) - 2),
              })
            }
          >
            <Minus size={12} />
          </button>
          <input
            type="number"
            min={10}
            max={180}
            aria-label="Font size in pixels"
            value={selectedText?.fontSize ?? 32}
            onChange={(e) => {
              const v = Math.max(10, Math.min(180, Number(e.target.value) || 32));
              editorStore.updateTextStyle({ fontSize: v }, false);
            }}
            onBlur={() => editorStore.commitSnapshot()}
          />
          <button
            type="button"
            title="Increase font size"
            onClick={() =>
              editorStore.updateTextStyle({
                fontSize: Math.min(180, (selectedText?.fontSize ?? 32) + 2),
              })
            }
          >
            <Plus size={12} />
          </button>
        </div>

        <label className={styles.colorControl} title="Text color">
          <Type size={14} />
          <input
            type="color"
            value={selectedText?.color ?? '#252b42'}
            onChange={(e) =>
              editorStore.updateTextStyle({ color: e.target.value }, true)
            }
            aria-label="Text color"
          />
        </label>

        <span className={styles.toolbarDivider} />

        <button
          className={`${styles.iconButton} ${
            selectedText?.fontWeight === '700' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Bold"
          onClick={() => editorStore.toggleBold()}
        >
          <Bold size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.fontStyle === 'italic' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Italic"
          onClick={() => editorStore.toggleItalic()}
        >
          <Italic size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textDecoration === 'underline' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Underline"
          onClick={() => editorStore.toggleUnderline()}
        >
          <Underline size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textDecoration === 'line-through' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Strikethrough"
          onClick={() => editorStore.toggleStrikethrough()}
        >
          <Strikethrough size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textTransform === 'uppercase' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Uppercase"
          style={{ fontSize: 11, fontWeight: 800 }}
          onClick={() => editorStore.toggleUppercase()}
        >
          AA
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textAlign === 'left' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Align left"
          onClick={() => editorStore.updateTextStyle({ textAlign: 'left' })}
        >
          <AlignLeft size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textAlign === 'center' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Align center"
          onClick={() => editorStore.updateTextStyle({ textAlign: 'center' })}
        >
          <AlignCenter size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selectedText?.textAlign === 'right' ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Align right"
          onClick={() => editorStore.updateTextStyle({ textAlign: 'right' })}
        >
          <AlignRight size={15} />
        </button>

        <span className={styles.toolbarDivider} />

        <button
          className={styles.iconButton}
          type="button"
          title="Duplicate layer (Ctrl+D)"
          onClick={() => editorStore.duplicateSelected()}
        >
          <Copy size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selected?.flipX ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Flip horizontal"
          onClick={() => editorStore.toggleFlipX()}
        >
          <FlipHorizontal2 size={15} />
        </button>
        <button
          className={`${styles.iconButton} ${
            selected?.flipY ? styles.iconButtonActive : ''
          }`}
          type="button"
          title="Flip vertical"
          onClick={() => editorStore.toggleFlipY()}
        >
          <FlipVertical2 size={15} />
        </button>

        <span className={styles.toolbarHint}>
          Ctrl+D duplicate · Double-click text to edit
        </span>
      </div>

      <main className={styles.workspace}>
        <aside className={styles.toolRail} aria-label="Add design elements">
          {RAIL_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                className={`${styles.railTool} ${
                  editorStore.activePanel === tool.id ? styles.railToolActive : ''
                }`}
                onClick={() => editorStore.setPanel(tool.id)}
              >
                <Icon size={18} />
                <span>{tool.label}</span>
              </button>
            );
          })}
        </aside>

        <aside
          className={`${styles.assetPanel} ${
            editorStore.mobilePanelOpen ? styles.assetPanelOpen : ''
          }`}
        >
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.eyebrow}>TINTRO SUITE</p>
              <h2>{PANEL_TITLES[editorStore.activePanel]}</h2>
            </div>
            <button
              className={`${styles.iconButton} ${styles.panelClose}`}
              type="button"
              title="Close panel"
              onClick={() => editorStore.closeMobilePanel()}
            >
              <X size={16} />
            </button>
          </div>

          {editorStore.activePanel === 'templates' && (
            <section>
              <div className={styles.chipRow}>
                {PRESET_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`${styles.chip} ${
                      presetCategory === cat.value ? styles.chipActive : ''
                    }`}
                    onClick={() => setPresetCategory(cat.value)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className={styles.presetList}>
                {filteredPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={styles.presetCard}
                    onClick={() => editorStore.applyPreset(preset.id, true)}
                  >
                    <div
                      className={styles.presetArt}
                      style={{ background: preset.previewGradient }}
                    >
                      <span>{preset.category.toUpperCase()}</span>
                      <strong>{preset.title}</strong>
                    </div>
                    <b>{preset.title}</b>
                    <small>{preset.description}</small>
                  </button>
                ))}
              </div>

              <button
                className={styles.wideButton}
                type="button"
                onClick={() => {
                  if (window.confirm('Clear every element from this design?')) {
                    editorStore.clearCanvas();
                  }
                }}
              >
                <Trash2 size={14} />
                Clear canvas
              </button>
            </section>
          )}

          {editorStore.activePanel === 'adjust' && (
            <section>
              {!selectedImage ? (
                <>
                  <p className={styles.panelCopy}>
                    Select any image layer on the canvas or upload a photo to
                    edit with 14 filter presets, tone sliders, vignette, matte
                    fade, frame borders, invert, and transforms.
                  </p>
                  <button
                    type="button"
                    className={styles.uploadDropzone}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <CloudUpload size={24} />
                    <b>Upload Photo to Edit</b>
                    <small>PNG, JPG, WEBP (max 5 MB)</small>
                  </button>
                </>
              ) : (
                <>
                  <p className={styles.panelCopy}>
                    Editing: <strong>{selectedImage.label}</strong>
                  </p>

                  <div className={styles.filterGrid}>
                    {PHOTO_FILTER_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`${styles.filterCard} ${
                          selectedImage.filterPreset === preset.id
                            ? styles.filterCardActive
                            : ''
                        }`}
                        onClick={() => editorStore.applyFilterPreset(preset.id)}
                      >
                        <span
                          className={styles.filterSwatch}
                          style={{ background: preset.swatch }}
                        />
                        {preset.name}
                      </button>
                    ))}
                  </div>

                  <div className={styles.subSectionTitle}>Light &amp; Color</div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Brightness</span>
                      <strong>{imageFilters.brightness}%</strong>
                    </label>
                    <input
                      type="range"
                      min={30}
                      max={200}
                      value={imageFilters.brightness}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { brightness: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Contrast</span>
                      <strong>{imageFilters.contrast}%</strong>
                    </label>
                    <input
                      type="range"
                      min={40}
                      max={200}
                      value={imageFilters.contrast}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { contrast: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Saturation</span>
                      <strong>{imageFilters.saturation}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={imageFilters.saturation}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { saturation: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Temperature (Cool / Warm)</span>
                      <strong>{imageFilters.temperature ?? 0}</strong>
                    </label>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      value={imageFilters.temperature ?? 0}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { temperature: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Warmth (Sepia)</span>
                      <strong>{imageFilters.sepia}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={imageFilters.sepia}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { sepia: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Hue Rotate</span>
                      <strong>{imageFilters.hueRotate}°</strong>
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={imageFilters.hueRotate}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { hueRotate: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.subSectionTitle}>Effects &amp; Detail</div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Matte Fade</span>
                      <strong>{imageFilters.fade ?? 0}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={imageFilters.fade ?? 0}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { fade: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Vignette</span>
                      <strong>{imageFilters.vignette ?? 0}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={imageFilters.vignette ?? 0}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { vignette: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Grayscale</span>
                      <strong>{imageFilters.grayscale}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={imageFilters.grayscale}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { grayscale: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Gaussian Blur</span>
                      <strong>{imageFilters.blur}px</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={0.5}
                      value={imageFilters.blur}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { blur: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Invert / Negative</span>
                      <strong>{imageFilters.invert ?? 0}%</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={imageFilters.invert ?? 0}
                      onChange={(e) =>
                        editorStore.updateImageFilters(
                          { invert: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.subSectionTitle}>Frame &amp; Fit</div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Corner Radius</span>
                      <strong>{selectedImage.borderRadius ?? 10}px</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={180}
                      value={selectedImage.borderRadius ?? 10}
                      onChange={(e) =>
                        editorStore.setBorderRadius(Number(e.target.value), false)
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Photo Frame Border</span>
                      <strong>{selectedImage.borderWidth ?? 0}px</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      value={selectedImage.borderWidth ?? 0}
                      onChange={(e) =>
                        editorStore.setImageBorder(
                          { borderWidth: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  {(selectedImage.borderWidth ?? 0) > 0 && (
                    <div className={styles.colorMiniRow}>
                      <span>Frame Color</span>
                      <input
                        type="color"
                        value={selectedImage.borderColor ?? '#ffffff'}
                        onChange={(e) =>
                          editorStore.setImageBorder(
                            { borderColor: e.target.value },
                            true,
                          )
                        }
                      />
                    </div>
                  )}

                  <div className={styles.toggleChipRow}>
                    <button
                      type="button"
                      className={`${styles.toggleChip} ${
                        (selectedImage.objectFit ?? 'cover') === 'cover'
                          ? styles.toggleChipActive
                          : ''
                      }`}
                      onClick={() => editorStore.setImageObjectFit('cover')}
                    >
                      Crop Fill
                    </button>
                    <button
                      type="button"
                      className={`${styles.toggleChip} ${
                        selectedImage.objectFit === 'contain'
                          ? styles.toggleChipActive
                          : ''
                      }`}
                      onClick={() => editorStore.setImageObjectFit('contain')}
                    >
                      Fit Full
                    </button>
                  </div>

                  <div className={styles.subSectionTitle}>Transform</div>

                  <div className={styles.quickRow}>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.rotateSelectedBy(-90)}
                    >
                      <RotateCcw size={13} /> -90°
                    </button>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.rotateSelectedBy(90)}
                    >
                      <RotateCw size={13} /> +90°
                    </button>
                  </div>

                  <div className={styles.quickRow}>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.toggleFlipX()}
                    >
                      <FlipHorizontal2 size={13} /> Flip H
                    </button>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.toggleFlipY()}
                    >
                      <FlipVertical2 size={13} /> Flip V
                    </button>
                  </div>

                  <div className={styles.quickRow}>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.centerSelected()}
                    >
                      <Crosshair size={13} /> Center
                    </button>
                    <button
                      type="button"
                      className={styles.wideButton}
                      onClick={() => editorStore.fitSelectedImageToCanvas()}
                    >
                      <Maximize2 size={13} /> Fill Canvas
                    </button>
                  </div>

                  <button
                    type="button"
                    className={styles.wideButton}
                    onClick={() => editorStore.resetImageFilters()}
                  >
                    <RotateCcw size={13} /> Reset Photo Adjustments
                  </button>
                </>
              )}
            </section>
          )}

          {editorStore.activePanel === 'text' && (
            <section>
              <p className={styles.panelCopy}>
                Add a text layer and pick from {FONT_OPTIONS.length} stylish
                InShot &amp; Google fonts.
              </p>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('heading')}
              >
                <strong className={styles.sampleHeading}>Add a heading</strong>
                <Plus size={15} color="#6c8cff" />
              </button>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('subheading')}
              >
                <strong className={styles.sampleSubheading}>
                  Add a subheading
                </strong>
                <Plus size={15} color="#6c8cff" />
              </button>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('body')}
              >
                <span className={styles.sampleBody}>Add body text</span>
                <Plus size={15} color="#6c8cff" />
              </button>

              <div className={styles.subSectionTitle}>
                Typography ({FONT_OPTIONS.length} Fonts)
              </div>

              <input
                type="search"
                className={styles.fontSearchInput}
                placeholder="Search fonts (Bebas, Pacifico, Playfair...)"
                value={fontSearch}
                onChange={(e) => setFontSearch(e.target.value)}
                aria-label="Search fonts"
              />

              <div className={styles.chipRow}>
                {FONT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`${styles.chip} ${
                      fontCategory === cat ? styles.chipActive : ''
                    }`}
                    onClick={() => setFontCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className={styles.fontListScroll}>
                {filteredFonts.map((font) => (
                  <button
                    key={font.name}
                    type="button"
                    className={`${styles.fontCard} ${
                      selectedText?.fontFamily === font.name
                        ? styles.fontCardActive
                        : ''
                    }`}
                    onClick={() =>
                      editorStore.updateTextStyle({ fontFamily: font.name })
                    }
                  >
                    <span
                      className={styles.fontCardPreview}
                      style={{ fontFamily: getFontCssFamily(font.name) }}
                    >
                      {font.name}
                    </span>
                    <span className={styles.fontCardMeta}>
                      {font.badge ?? font.category}
                    </span>
                  </button>
                ))}
              </div>

              {selectedText && (
                <>
                  <div className={styles.subSectionTitle}>Style &amp; Spacing</div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Font Size</span>
                      <strong>{selectedText.fontSize}px</strong>
                    </label>
                    <input
                      type="range"
                      min={12}
                      max={160}
                      value={selectedText.fontSize}
                      onChange={(e) =>
                        editorStore.updateTextStyle(
                          { fontSize: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Letter Spacing</span>
                      <strong>{selectedText.letterSpacing ?? 0}px</strong>
                    </label>
                    <input
                      type="range"
                      min={-4}
                      max={20}
                      step={0.5}
                      value={selectedText.letterSpacing ?? 0}
                      onChange={(e) =>
                        editorStore.updateTextStyle(
                          { letterSpacing: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Line Height</span>
                      <strong>{selectedText.lineHeight.toFixed(2)}</strong>
                    </label>
                    <input
                      type="range"
                      min={0.8}
                      max={2.4}
                      step={0.05}
                      value={selectedText.lineHeight}
                      onChange={(e) =>
                        editorStore.updateTextStyle(
                          { lineHeight: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  <div className={styles.adjustSliderRow}>
                    <label>
                      <span>Text Outline / Stroke</span>
                      <strong>{selectedText.textStrokeWidth ?? 0}px</strong>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={selectedText.textStrokeWidth ?? 0}
                      onChange={(e) =>
                        editorStore.updateTextStyle(
                          { textStrokeWidth: Number(e.target.value) },
                          false,
                        )
                      }
                      onMouseUp={() => editorStore.commitSnapshot()}
                    />
                  </div>

                  {(selectedText.textStrokeWidth ?? 0) > 0 && (
                    <div className={styles.colorMiniRow}>
                      <span>Outline Color</span>
                      <input
                        type="color"
                        value={selectedText.textStrokeColor ?? '#252b42'}
                        onChange={(e) =>
                          editorStore.updateTextStyle({
                            textStrokeColor: e.target.value,
                          })
                        }
                      />
                    </div>
                  )}

                  <div className={styles.toggleChipRow}>
                    <button
                      type="button"
                      className={`${styles.toggleChip} ${
                        selectedText.textBgEnabled ? styles.toggleChipActive : ''
                      }`}
                      onClick={() =>
                        editorStore.updateTextStyle({
                          textBgEnabled: !selectedText.textBgEnabled,
                          textBgColor: selectedText.textBgColor ?? '#eef2ff',
                        })
                      }
                    >
                      BG Highlight
                    </button>
                    <button
                      type="button"
                      className={`${styles.toggleChip} ${
                        selectedText.shadow ? styles.toggleChipActive : ''
                      }`}
                      onClick={() => editorStore.toggleShadow()}
                    >
                      Text Shadow
                    </button>
                  </div>

                  {selectedText.textBgEnabled && (
                    <div className={styles.colorMiniRow}>
                      <span>Background Color</span>
                      <input
                        type="color"
                        value={selectedText.textBgColor ?? '#eef2ff'}
                        onChange={(e) =>
                          editorStore.updateTextStyle({
                            textBgColor: e.target.value,
                          })
                        }
                      />
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {editorStore.activePanel === 'elements' && (
            <section>
              <p className={styles.panelCopy}>
                Add vector shapes and accents to build your composition.
              </p>
              <div className={styles.shapeGrid}>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('rectangle')}
                >
                  <span className={`${styles.shapePreview} ${styles.rectPreview}`} />
                  Rectangle
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('rounded')}
                >
                  <span className={`${styles.shapePreview} ${styles.roundedPreview}`} />
                  Rounded
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('circle')}
                >
                  <span className={`${styles.shapePreview} ${styles.circlePreview}`} />
                  Circle
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('triangle')}
                >
                  <span className={styles.trianglePreview} />
                  Triangle
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('star')}
                >
                  <span className={styles.starPreview} />
                  Star
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('diamond')}
                >
                  <span className={`${styles.shapePreview} ${styles.diamondPreview}`} />
                  Diamond
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('line')}
                >
                  <span className={`${styles.shapePreview} ${styles.linePreview}`} />
                  Line
                </button>
              </div>

              <label className={styles.fieldLabel} htmlFor="shapeColor">
                Shape color
              </label>
              <input
                className={styles.fullColor}
                id="shapeColor"
                type="color"
                value={editorStore.shapeColor}
                onChange={(e) => editorStore.setShapeColor(e.target.value)}
              />
            </section>
          )}

          {editorStore.activePanel === 'draw' && (
            <section>
              <p className={styles.panelCopy}>
                Paint freehand directly onto the canvas, then save your stroke
                as an editable image layer.
              </p>

              <label className={styles.fieldLabel} htmlFor="brushColor">
                Brush color
              </label>
              <input
                id="brushColor"
                className={styles.fullColor}
                type="color"
                value={editorStore.brushColor}
                onChange={(e) => editorStore.setBrushColor(e.target.value)}
              />
              <div className={styles.swatchRowWrap}>
                {BRUSH_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={styles.brushSwatch}
                    style={{ background: c }}
                    aria-label={`Brush color ${c}`}
                    onClick={() => editorStore.setBrushColor(c)}
                  />
                ))}
              </div>

              <div className={styles.adjustSliderRow} style={{ marginTop: 16 }}>
                <label>
                  <span>Brush Size</span>
                  <strong>{editorStore.brushSize}px</strong>
                </label>
                <input
                  type="range"
                  min={2}
                  max={48}
                  value={editorStore.brushSize}
                  onChange={(e) =>
                    editorStore.setBrushSize(Number(e.target.value))
                  }
                />
              </div>

              <button
                type="button"
                className={`${styles.wideButton}`}
                style={{
                  background: hasBrushStrokes ? '#7866ed' : undefined,
                  color: hasBrushStrokes ? '#fff' : undefined,
                  borderColor: hasBrushStrokes ? '#7866ed' : undefined,
                }}
                onClick={saveBrushAsLayer}
              >
                <CheckCircle2 size={14} /> Save Drawing as Layer
              </button>
              <button
                type="button"
                className={styles.wideButton}
                onClick={clearBrushCanvas}
              >
                <Trash2 size={14} /> Clear Strokes
              </button>
            </section>
          )}

          {editorStore.activePanel === 'uploads' && (
            <section>
              <p className={styles.panelCopy}>
                Upload a photo from your device to edit with Photoshop-style
                filters, rotation, shadows, and blend modes.
              </p>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleUploadImage}
              />
              <button
                className={styles.uploadDropzone}
                type="button"
                onClick={() => imageInputRef.current?.click()}
              >
                <CloudUpload size={26} />
                <b>Upload an image</b>
                <small>PNG, JPG, WEBP (max 5 MB)</small>
              </button>
              <div className={styles.panelNote}>
                Tip: switch to the <strong>Photo</strong> tab after uploading to
                adjust brightness, contrast, blur, and filters.
              </div>
            </section>
          )}

          {editorStore.activePanel === 'background' && (
            <section>
              <p className={styles.panelCopy}>
                Choose a background color for your canvas.
              </p>
              <label className={styles.fieldLabel} htmlFor="backgroundColor">
                Canvas background
              </label>
              <input
                className={styles.fullColor}
                id="backgroundColor"
                type="color"
                value={editorStore.background}
                onChange={(e) => editorStore.setBackground(e.target.value, true)}
              />

              <div className={styles.swatchRow}>
                {BACKGROUND_SWATCHES.map((sw) => (
                  <button
                    key={sw.color}
                    type="button"
                    className={styles.swatch}
                    style={{ background: sw.color }}
                    aria-label={sw.label}
                    onClick={() => editorStore.setBackground(sw.color, true)}
                  />
                ))}
              </div>

              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={editorStore.showGrid}
                  onChange={(e) => editorStore.toggleGrid(e.target.checked)}
                />
                Show canvas grid
              </label>
            </section>
          )}
        </aside>

        <section className={styles.stageArea}>
          <div className={styles.stageTopline}>
            <span>
              PAGE 1 · {CANVAS_WIDTH} × {CANVAS_HEIGHT} px
            </span>
            <span className={styles.stackBadge}>
              Photoshop Filters · Blend Modes · HD 2x Export
            </span>
          </div>

          <div
            ref={stageScrollRef}
            className={styles.stageScroll}
            onPointerDown={() => {
              if (!editorStore.brushActive) {
                editorStore.selectElement(null);
              }
            }}
          >
            <div
              className={styles.stageViewport}
              style={{
                width: CANVAS_WIDTH * scaleFactor,
                height: CANVAS_HEIGHT * scaleFactor,
              }}
            >
              <div
                className={`${styles.designCanvas} ${
                  editorStore.showGrid ? styles.showGrid : ''
                }`}
                style={{
                  backgroundColor: editorStore.background,
                  transform: `scale(${scaleFactor})`,
                }}
                aria-label="Design canvas"
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget && !editorStore.brushActive) {
                    editorStore.selectElement(null);
                  }
                }}
              >
                {editorStore.elements.length === 0 ? (
                  <div className={styles.canvasEmpty}>
                    <ImageIcon size={36} strokeWidth={1.5} />
                    <strong>Your canvas is ready</strong>
                    <span>Add text, shapes, drawings or photos to begin.</span>
                    <div className={styles.emptyActions}>
                      <button
                        type="button"
                        onClick={() => editorStore.addText('heading')}
                      >
                        Add your first text
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          editorStore.applyPreset('creative-portfolio', true)
                        }
                      >
                        Load sample design
                      </button>
                    </div>
                  </div>
                ) : (
                  editorStore.elements.map((el) => (
                    <CanvasElementView
                      key={el.id}
                      element={el}
                      selected={editorStore.selectedId === el.id}
                      editing={editorStore.editingTextId === el.id}
                      interactive={!editorStore.brushActive}
                      onStartDrag={handleStartDrag}
                      onStartResize={handleStartResize}
                      onDoubleClickText={(id) =>
                        editorStore.startEditingText(id)
                      }
                      onFinishEditText={(id, text) =>
                        editorStore.finishEditingText(id, text)
                      }
                    />
                  ))
                )}

                {editorStore.brushActive && (
                  <>
                    <div className={styles.brushBanner}>
                      Brush Mode Active — draw on canvas, then click &ldquo;Save
                      Drawing as Layer&rdquo;
                    </div>
                    <canvas
                      ref={brushCanvasRef}
                      width={CANVAS_WIDTH}
                      height={CANVAS_HEIGHT}
                      className={styles.brushCanvas}
                      onPointerDown={handleBrushDown}
                      onPointerMove={handleBrushMove}
                      onPointerUp={handleBrushUp}
                      onPointerLeave={handleBrushUp}
                    />
                  </>
                )}
              </div>
            </div>
          </div>

          <footer className={styles.stageFooter}>
            <div className={styles.historyActions}>
              <button
                className={styles.iconButton}
                type="button"
                title="Undo (Ctrl+Z)"
                disabled={!editorStore.canUndo}
                onClick={() => editorStore.undo()}
              >
                <Undo2 size={15} />
              </button>
              <button
                className={styles.iconButton}
                type="button"
                title="Redo (Ctrl+Y)"
                disabled={!editorStore.canRedo}
                onClick={() => editorStore.redo()}
              >
                <Redo2 size={15} />
              </button>
              <button
                className={styles.iconButton}
                type="button"
                title="Delete selected element"
                onClick={() => editorStore.deleteSelected()}
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className={styles.zoomActions}>
              <button
                className={styles.iconButton}
                type="button"
                title="Zoom out"
                onClick={() => editorStore.zoomOut()}
              >
                <Minus size={14} />
              </button>
              <input
                type="range"
                min={50}
                max={120}
                step={5}
                value={editorStore.zoom}
                onChange={(e) => editorStore.setZoom(Number(e.target.value))}
                aria-label="Zoom"
              />
              <span className={styles.zoomLevel}>{editorStore.zoom}%</span>
              <button
                className={styles.iconButton}
                type="button"
                title="Zoom in"
                onClick={() => editorStore.zoomIn()}
              >
                <Plus size={14} />
              </button>
            </div>
          </footer>
        </section>

        <aside className={styles.propertiesPanel}>
          <div className={styles.panelHeading}>
            <div>
              <p className={styles.eyebrow}>PHOTOSHOP LAYERS</p>
              <h2>Layers</h2>
            </div>
          </div>

          <div className={styles.selectionCard}>
            {selected ? (
              <>
                {selected.type === 'image' ? (
                  <ImageIcon size={18} color="#7866ed" />
                ) : selected.type === 'text' ? (
                  <Type size={18} color="#7866ed" />
                ) : (
                  <Shapes size={18} color="#7866ed" />
                )}
                <b>{selected.label}</b>
                <span>
                  {selected.type.charAt(0).toUpperCase() +
                    selected.type.slice(1)}{' '}
                  · {selected.blendMode ?? 'normal'}
                </span>
              </>
            ) : (
              <>
                <MousePointer2 size={18} color="#9588e9" />
                <b>No element selected</b>
                <span>Click an item on your canvas to edit it.</span>
              </>
            )}
          </div>

          <div className={styles.layerHeading}>
            <b>Page layers</b>
            <span>{editorStore.elements.length}</span>
          </div>

          <div className={styles.layersList}>
            {editorStore.sortedLayersDescending.length === 0 ? (
              <p className={styles.emptyLayers}>Your layers will appear here.</p>
            ) : (
              editorStore.sortedLayersDescending.map((el) => {
                const isHidden = el.visible === false;
                return (
                  <div
                    key={el.id}
                    className={`${styles.layerRowWrap} ${
                      isHidden ? styles.layerHidden : ''
                    }`}
                  >
                    <button
                      type="button"
                      className={`${styles.layerRow} ${
                        editorStore.selectedId === el.id
                          ? styles.layerRowActive
                          : ''
                      }`}
                      onClick={() => editorStore.selectElement(el.id)}
                    >
                      {el.type === 'text' ? (
                        <Type size={13} />
                      ) : el.type === 'image' ? (
                        <ImageIcon size={13} />
                      ) : (
                        <Shapes size={13} />
                      )}
                      <span>{el.label}</span>
                      {el.locked ? <Lock size={12} /> : <GripHorizontal size={12} />}
                    </button>
                    <button
                      type="button"
                      className={styles.layerEyeBtn}
                      aria-label={isHidden ? `Show ${el.label}` : `Hide ${el.label}`}
                      onClick={() => editorStore.toggleVisibility(el.id)}
                    >
                      {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className={styles.quickRow}>
            <button
              className={styles.wideButton}
              type="button"
              onClick={() => editorStore.bringForward()}
            >
              <ArrowUp size={13} /> Forward
            </button>
            <button
              className={styles.wideButton}
              type="button"
              onClick={() => editorStore.sendBackward()}
            >
              <ArrowDown size={13} /> Back
            </button>
          </div>

          <div
            className={`${styles.selectedProperties} ${
              !selected ? styles.selectedPropertiesDisabled : ''
            }`}
          >
            <label className={styles.fieldLabel} htmlFor="blendMode">
              Blend Mode
            </label>
            <select
              id="blendMode"
              className={styles.compactSelect}
              disabled={!selected}
              value={selected?.blendMode ?? 'normal'}
              onChange={(e) =>
                editorStore.setBlendMode(e.target.value as BlendMode)
              }
            >
              {BLEND_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            <label className={styles.fieldLabel} htmlFor="elementOpacity">
              Opacity <span>{Math.round((selected?.opacity ?? 1) * 100)}%</span>
            </label>
            <input
              id="elementOpacity"
              type="range"
              min={10}
              max={100}
              disabled={!selected}
              value={Math.round((selected?.opacity ?? 1) * 100)}
              onChange={(e) =>
                editorStore.setOpacity(Number(e.target.value), false)
              }
              onMouseUp={() => editorStore.commitSnapshot()}
            />

            <label className={styles.fieldLabel} htmlFor="elementRotation">
              Rotation <span>{selected?.rotation ?? 0}°</span>
            </label>
            <input
              id="elementRotation"
              type="range"
              min={-180}
              max={180}
              disabled={!selected}
              value={selected?.rotation ?? 0}
              onChange={(e) =>
                editorStore.setRotation(Number(e.target.value), false)
              }
              onMouseUp={() => editorStore.commitSnapshot()}
            />

            <label className={styles.checkRow}>
              <input
                type="checkbox"
                disabled={!selected}
                checked={selected?.shadow ?? false}
                onChange={() => editorStore.toggleShadow()}
              />
              Drop shadow
            </label>

            <label className={styles.checkRow}>
              <input
                type="checkbox"
                disabled={!selected}
                checked={selected?.locked ?? false}
                onChange={(e) => editorStore.setLocked(e.target.checked)}
              />
              Lock selected element
            </label>
          </div>
        </aside>
      </main>

      {editorStore.toastMessage && (
        <div className={styles.toast} role="status" aria-live="polite">
          {editorStore.toastMessage}
        </div>
      )}
    </div>
  );
});

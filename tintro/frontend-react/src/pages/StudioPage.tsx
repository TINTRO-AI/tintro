import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import html2canvas from 'html2canvas';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  CheckCircle2,
  CloudUpload,
  Download,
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
  Save,
  Shapes,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { CanvasElementView } from '../components/CanvasElementView';
import { BACKGROUND_SWATCHES, STARTER_PRESETS } from '../data/templates';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../stores/EditorStore';
import { useStores } from '../stores/RootStore';
import type {
  CanvasElement,
  EditorPanelId,
  FontFamily,
  ResizeHandlePosition,
} from '../types/design';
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

const FONT_FAMILIES: FontFamily[] = [
  'DM Sans',
  'Poppins',
  'Arial',
  'Georgia',
  'Playfair Display',
];

const FONT_SIZES = [16, 20, 24, 32, 40, 48, 64, 80] as const;

const RAIL_TOOLS: { id: EditorPanelId; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'templates', label: 'Design', icon: LayoutGrid },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'elements', label: 'Shapes', icon: Shapes },
  { id: 'uploads', label: 'Uploads', icon: CloudUpload },
  { id: 'background', label: 'BG', icon: PaintBucket },
];

const PANEL_TITLES: Record<EditorPanelId, string> = {
  templates: 'Your design',
  text: 'Add text',
  elements: 'Elements',
  uploads: 'Uploads',
  background: 'Background',
};

export const StudioPage = observer(function StudioPage() {
  const { editorStore } = useStores();
  const [searchParams, setSearchParams] = useSearchParams();
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const interactionRef = useRef<InteractionState | null>(null);
  const [exporting, setExporting] = useState(false);

  // Load a requested template from URL query parameter (?template=...).
  useEffect(() => {
    const requestedTemplate = searchParams.get('template');
    if (requestedTemplate) {
      editorStore.applyPreset(requestedTemplate, true);
      searchParams.delete('template');
      setSearchParams(searchParams, { replace: true });
    }
  }, [editorStore, searchParams, setSearchParams]);

  // Fit initial canvas zoom smoothly to available viewport width.
  useEffect(() => {
    const node = stageScrollRef.current;
    if (!node) return;
    const availWidth = Math.max(420, node.clientWidth - 64);
    const availHeight = Math.max(320, node.clientHeight - 56);
    const fitScale = Math.min(availWidth / CANVAS_WIDTH, availHeight / CANVAS_HEIGHT);
    const fitPercent = Math.max(50, Math.min(90, Math.floor((fitScale * 100) / 5) * 5));
    editorStore.setZoom(fitPercent);
  }, [editorStore]);

  // Keyboard shortcuts matching original Tintro studio.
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
        const nextX = Math.max(0, Math.min(CANVAS_WIDTH - state.origW, state.origX + dx));
        const nextY = Math.max(0, Math.min(CANVAS_HEIGHT - state.origH, state.origY + dy));
        editorStore.updateElementBounds(
          state.id,
          { x: Math.round(nextX), y: Math.round(nextY), width: state.origW, height: state.origH },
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
    if (element.locked || event.button !== 0 || !canvasRef.current) return;

    event.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    interactionRef.current = {
      mode: 'drag',
      id: element.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: element.x,
      origY: element.y,
      origW: element.width,
      origH: element.height,
      scale: rect.width / CANVAS_WIDTH,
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
    if (element.locked || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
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
      scale: rect.width / CANVAS_WIDTH,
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

  const handleDownload = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    editorStore.selectElement(null);

    // Wait one tick so selection handles unmount cleanly before capture.
    await new Promise((resolve) => window.requestAnimationFrame(() => resolve(undefined)));

    try {
      const rendered = await html2canvas(canvasRef.current, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      const safeName =
        editorStore.designName
          .trim()
          .replace(/[^a-z0-9-_]+/gi, '-') || 'tintro-design';
      link.download = `${safeName}.png`;
      link.href = rendered.toDataURL('image/png');
      link.click();
      editorStore.showToast('PNG downloaded');
    } catch {
      editorStore.showToast('Could not export this design.');
    } finally {
      setExporting(false);
    }
  };

  const selected = editorStore.selectedElement;
  const selectedText = editorStore.selectedTextElement;
  const scaleFactor = editorStore.zoom / 100;

  return (
    <div className={styles.editorShell}>
      <header className={styles.topbar}>
        <Link to="/home" className={styles.brand} aria-label="Tintro home">
          <BrandMark size={34} iconSize={17} borderRadius={10} />
          <span>Tintro</span>
        </Link>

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
                <span>Download</span>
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
          value={selectedText?.fontFamily ?? 'DM Sans'}
          onChange={(e) =>
            editorStore.updateTextStyle({ fontFamily: e.target.value as FontFamily })
          }
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>

        <select
          className={styles.sizeSelect}
          aria-label="Font size"
          value={
            selectedText && FONT_SIZES.includes(selectedText.fontSize as (typeof FONT_SIZES)[number])
              ? selectedText.fontSize
              : 32
          }
          onChange={(e) =>
            editorStore.updateTextStyle({ fontSize: Number(e.target.value) })
          }
        >
          {FONT_SIZES.map((sz) => (
            <option key={sz} value={sz}>
              {sz}
            </option>
          ))}
        </select>

        <label className={styles.colorControl} title="Text color">
          <Type size={14} />
          <input
            type="color"
            value={selectedText?.color ?? '#25243a'}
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

        <span className={styles.toolbarHint}>
          Double-click text to edit inline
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
              <p className={styles.eyebrow}>TINTRO STUDIO</p>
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
              <p className={styles.panelCopy}>
                Pick a starter template or clear the stage to build from scratch.
              </p>

              <div className={styles.presetList}>
                {STARTER_PRESETS.slice(0, 4).map((preset) => (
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
                      <span>TEMPLATE</span>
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

          {editorStore.activePanel === 'text' && (
            <section>
              <p className={styles.panelCopy}>
                Add a text layer and double-click it to start typing.
              </p>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('heading')}
              >
                <strong className={styles.sampleHeading}>Add a heading</strong>
                <Plus size={15} color="#7866ed" />
              </button>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('subheading')}
              >
                <strong className={styles.sampleSubheading}>
                  Add a subheading
                </strong>
                <Plus size={15} color="#7866ed" />
              </button>
              <button
                className={styles.addOption}
                type="button"
                onClick={() => editorStore.addText('body')}
              >
                <span className={styles.sampleBody}>Add body text</span>
                <Plus size={15} color="#7866ed" />
              </button>
            </section>
          )}

          {editorStore.activePanel === 'elements' && (
            <section>
              <p className={styles.panelCopy}>
                Add simple shapes to build your layout.
              </p>
              <div className={styles.shapeGrid}>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('rectangle')}
                >
                  <span
                    className={`${styles.shapePreview} ${styles.rectPreview}`}
                  />
                  Rectangle
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('circle')}
                >
                  <span
                    className={`${styles.shapePreview} ${styles.circlePreview}`}
                  />
                  Circle
                </button>
                <button
                  className={styles.shapeOption}
                  type="button"
                  onClick={() => editorStore.addShape('line')}
                >
                  <span
                    className={`${styles.shapePreview} ${styles.linePreview}`}
                  />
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

          {editorStore.activePanel === 'uploads' && (
            <section>
              <p className={styles.panelCopy}>
                Upload an image from your device. Images stay in this
                browser&apos;s saved design.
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
                Tip: select an image on the canvas to move and resize it.
              </div>
            </section>
          )}

          {editorStore.activePanel === 'background' && (
            <section>
              <p className={styles.panelCopy}>
                Choose a background for your page.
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
            <span>PAGE 1 · {CANVAS_WIDTH} × {CANVAS_HEIGHT} px</span>
            <span className={styles.stackBadge}>
              TypeScript · React · MobX · RxJS
            </span>
          </div>

          <div
            ref={stageScrollRef}
            className={styles.stageScroll}
            onPointerDown={() => editorStore.selectElement(null)}
          >
            <div
              className={styles.stageViewport}
              style={{
                width: CANVAS_WIDTH * scaleFactor,
                height: CANVAS_HEIGHT * scaleFactor,
              }}
            >
              <div
                ref={canvasRef}
                className={`${styles.designCanvas} ${
                  editorStore.showGrid ? styles.showGrid : ''
                }`}
                style={{
                  backgroundColor: editorStore.background,
                  transform: `scale(${scaleFactor})`,
                }}
                aria-label="Design canvas"
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) {
                    editorStore.selectElement(null);
                  }
                }}
              >
                {editorStore.elements.length === 0 ? (
                  <div className={styles.canvasEmpty}>
                    <ImageIcon size={36} strokeWidth={1.5} />
                    <strong>Your canvas is ready</strong>
                    <span>Add text, shapes or images to begin.</span>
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
              <p className={styles.eyebrow}>CUSTOMIZE</p>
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
                  layer selected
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
              editorStore.sortedLayersDescending.map((el) => (
                <button
                  key={el.id}
                  type="button"
                  className={`${styles.layerRow} ${
                    editorStore.selectedId === el.id ? styles.layerRowActive : ''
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
              ))
            )}
          </div>

          <div className={styles.layerActions}>
            <button
              className={styles.wideButton}
              type="button"
              onClick={() => editorStore.bringForward()}
            >
              <ArrowUp size={13} />
              Bring forward
            </button>
            <button
              className={styles.wideButton}
              type="button"
              onClick={() => editorStore.sendBackward()}
            >
              <ArrowDown size={13} />
              Send backward
            </button>
          </div>

          <div
            className={`${styles.selectedProperties} ${
              !selected ? styles.selectedPropertiesDisabled : ''
            }`}
          >
            <label className={styles.fieldLabel} htmlFor="elementOpacity">
              Opacity{' '}
              <span>{Math.round((selected?.opacity ?? 1) * 100)}%</span>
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
              onMouseUp={(e) =>
                editorStore.setOpacity(
                  Number((e.target as HTMLInputElement).value),
                  true,
                )
              }
              onTouchEnd={(e) =>
                editorStore.setOpacity(
                  Number((e.target as HTMLInputElement).value),
                  true,
                )
              }
            />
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

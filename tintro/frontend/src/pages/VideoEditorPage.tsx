import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  Bold,
  Copy,
  Download,
  Film,
  Italic,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import {
  FONT_CATEGORIES,
  FONT_OPTIONS,
  ensureFontLoaded,
  getFontCssFamily,
  type FontCategory,
} from '../data/fonts';
import { useStores } from '../stores/RootStore';
import {
  ASPECT_RATIO_DIMENSIONS,
  type VideoAspectRatio,
  type VideoAudioTrackId,
  type VideoFilterId,
  type VideoPanelTab,
  type VideoTextPosition,
  type VideoTransition,
} from '../types/video';
import { VideoAudioSynth } from '../utils/audioSynth';
import { VIDEO_FILTER_CSS } from '../utils/filters';
import styles from './VideoEditorPage.module.css';

const RAIL_TABS: { id: VideoPanelTab; label: string; icon: typeof Film }[] = [
  { id: 'clips', label: 'Clips', icon: Film },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'filters', label: 'Filters', icon: Sparkles },
  { id: 'motion', label: 'Motion', icon: Wand2 },
  { id: 'audio', label: 'Audio', icon: Music },
];

const AUDIO_TRACKS: { id: VideoAudioTrackId; label: string; bpm: string }[] = [
  { id: 'none', label: 'No Background Audio', bpm: 'Muted' },
  { id: 'lofi', label: 'Lo-Fi Chill Beat', bpm: '84 BPM · Synth' },
  { id: 'upbeat', label: 'Upbeat Pop Loop', bpm: '122 BPM · Synth' },
  { id: 'cinematic', label: 'Cinematic Pulse', bpm: '72 BPM · Synth' },
];

function formatTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export const VideoEditorPage = observer(function VideoEditorPage() {
  const { videoStore } = useStores();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const synthRef = useRef<VideoAudioSynth>(new VideoAudioSynth());
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [fontCategory, setFontCategory] = useState<FontCategory>('All');
  const [fontSearch, setFontSearch] = useState('');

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

  const dims = ASPECT_RATIO_DIMENSIONS[videoStore.aspectRatio];

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  };

  // Preload clip images for smooth real-time playback & WebM export.
  const ensureImage = (src: string): HTMLImageElement | null => {
    if (!src) return null;
    const cached = imageCacheRef.current.get(src);
    if (cached) return cached;
    const img = new Image();
    img.src = src;
    imageCacheRef.current.set(src, img);
    return img;
  };

  // Draw the current frame onto the preview/export canvas.
  const drawFrame = (timeSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dims;
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    const { clip, index, localTime, progress } = videoStore.getActiveClipAt(timeSec);
    if (!clip) {
      ctx.restore();
      return;
    }

    // Compute smooth transition transform/alpha for first 0.55s of clip.
    // Keep opening/paused frames at full visibility so t=0 never looks blank.
    const transDur = 0.55;
    const skipIntroFade = !videoStore.isPlaying && localTime < 0.08;
    const tNorm = skipIntroFade || (index === 0 && localTime < 0.08)
      ? 1
      : Math.min(1, localTime / transDur);
    let alpha = 1;
    let offsetX = 0;
    let extraZoom = 1;

    if (clip.transition === 'fade') {
      alpha = index === 0 ? Math.max(0.2, tNorm) : tNorm;
    } else if (clip.transition === 'slide-left') {
      offsetX = (1 - tNorm) * width * 0.25;
      alpha = Math.min(1, 0.25 + tNorm * 0.75);
    } else if (clip.transition === 'zoom') {
      extraZoom = 1.18 - tNorm * 0.18;
      alpha = Math.min(1, 0.35 + tNorm * 0.65);
    }

    // Subtle InShot Ken Burns motion across clip duration.
    const kbZoom = clip.kenBurns ? 1 + progress * 0.08 : 1;
    const totalZoom = kbZoom * extraZoom;

    ctx.globalAlpha = alpha;
    ctx.save();
    ctx.translate(width / 2 + offsetX, height / 2);
    ctx.scale(totalZoom, totalZoom);
    ctx.filter = VIDEO_FILTER_CSS[clip.filter]?.css ?? 'none';

    if (clip.mediaType === 'image' && clip.src) {
      const img = ensureImage(clip.src);
      if (img && img.complete && img.naturalWidth > 0) {
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const boxRatio = width / height;
        let dw = width;
        let dh = height;
        if (imgRatio > boxRatio) {
          dw = height * imgRatio;
        } else {
          dh = width / imgRatio;
        }
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      } else {
        ctx.fillStyle = clip.color;
        ctx.fillRect(-width / 2, -height / 2, width, height);
      }
    } else {
      ctx.fillStyle = clip.color;
      ctx.fillRect(-width / 2, -height / 2, width, height);
    }
    ctx.restore();

    // Readability gradient overlay behind text captions.
    if (clip.title || clip.subtitle) {
      ctx.filter = 'none';
      const grad = ctx.createLinearGradient(0, height * 0.35, 0, height);
      grad.addColorStop(0, 'rgba(0,0,0,0.08)');
      grad.addColorStop(1, 'rgba(0,0,0,0.62)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const textY =
        clip.textPosition === 'top'
          ? height * 0.2
          : clip.textPosition === 'bottom'
            ? height * 0.74
            : height * 0.48;

      const align = clip.textAlign ?? 'center';
      const anchorX =
        align === 'left'
          ? width * 0.08
          : align === 'right'
            ? width * 0.92
            : width / 2;
      const fontName = clip.fontFamily ?? 'Outfit';
      const fontFamilyCss = getFontCssFamily(fontName);
      const fontWeight = clip.fontWeight ?? '800';
      const fontStyle = clip.fontStyle ?? 'normal';
      const titleText = clip.textUppercase ? clip.title.toUpperCase() : clip.title;
      const strokeW = clip.textStrokeWidth ?? 0;

      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
          `${clip.letterSpacing ?? 0}px`;
      }

      const useShadow = clip.textShadow !== false;
      if (useShadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 22;
      } else {
        ctx.shadowBlur = 0;
      }

      if (titleText) {
        ctx.font = `${fontStyle} ${fontWeight} ${clip.fontSize}px ${fontFamilyCss}`;
        if (clip.textBgEnabled) {
          const m = ctx.measureText(titleText);
          const boxW = Math.min(width * 0.92, m.width + 44);
          const boxH = clip.fontSize * 1.32;
          const bx =
            align === 'left'
              ? anchorX - 20
              : align === 'right'
                ? anchorX - boxW + 20
                : anchorX - boxW / 2;
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.fillStyle = clip.textBgColor || '#252b42';
          ctx.beginPath();
          ctx.roundRect(bx, textY - boxH / 2, boxW, boxH, 16);
          ctx.fill();
          ctx.restore();
        }

        if (strokeW > 0) {
          ctx.lineWidth = strokeW * 2;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = clip.textStrokeColor || '#111827';
          ctx.strokeText(titleText, anchorX, textY, width * 0.88);
        }
        ctx.fillStyle = clip.textColor || '#ffffff';
        ctx.fillText(titleText, anchorX, textY, width * 0.88);
      }

      if (clip.subtitle) {
        const subOffset = clip.textBgEnabled ? clip.fontSize * 1.16 : clip.fontSize * 0.9;
        ctx.font = `500 ${Math.round(clip.fontSize * 0.44)}px "DM Sans", sans-serif`;
        ctx.globalAlpha = alpha * 0.92;
        if (strokeW > 0) {
          ctx.lineWidth = Math.max(1.5, strokeW);
          ctx.strokeStyle = clip.textStrokeColor || '#111827';
          ctx.strokeText(
            clip.subtitle,
            anchorX,
            textY + subOffset,
            width * 0.82,
          );
        }
        ctx.fillStyle = clip.textColor || '#ffffff';
        ctx.fillText(
          clip.subtitle,
          anchorX,
          textY + subOffset,
          width * 0.82,
        );
      }
    }

    ctx.restore();
  };

  // Redraw when clip properties, time, or ratio change.
  useEffect(() => {
    const id = window.requestAnimationFrame(() => drawFrame(videoStore.currentTime));
    return () => window.cancelAnimationFrame(id);
  }, [
    videoStore.currentTime,
    videoStore.aspectRatio,
    videoStore.clips.length,
    videoStore.selectedClip?.title,
    videoStore.selectedClip?.subtitle,
    videoStore.selectedClip?.filter,
    videoStore.selectedClip?.transition,
    videoStore.selectedClip?.kenBurns,
    videoStore.selectedClip?.textPosition,
    videoStore.selectedClip?.textColor,
    videoStore.selectedClip?.fontSize,
    videoStore.selectedClip?.fontFamily,
    videoStore.selectedClip?.fontWeight,
    videoStore.selectedClip?.fontStyle,
    videoStore.selectedClip?.textAlign,
    videoStore.selectedClip?.letterSpacing,
    videoStore.selectedClip?.textUppercase,
    videoStore.selectedClip?.textBgEnabled,
    videoStore.selectedClip?.textBgColor,
    videoStore.selectedClip?.textStrokeWidth,
    videoStore.selectedClip?.textStrokeColor,
    videoStore.selectedClip?.textShadow,
    videoStore.selectedClip?.durationSec,
    videoStore.selectedClipId,
  ]);

  // Preload images on mount so first frame is crisp.
  useEffect(() => {
    videoStore.clips.forEach((clip) => {
      if (clip.mediaType === 'image' && clip.src) {
        const img = ensureImage(clip.src);
        if (img && !img.complete) {
          img.onload = () => drawFrame(videoStore.currentTime);
        }
      }
    });
  }, [videoStore.clips.length]);

  // Real-time playback loop + Web Audio API beat synth.
  useEffect(() => {
    if (!videoStore.isPlaying) {
      synthRef.current.stop();
      return;
    }

    synthRef.current.start(videoStore.audioTrack, videoStore.audioVolume);
    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const next = videoStore.currentTime + dt;
      if (next >= videoStore.totalDuration) {
        videoStore.setCurrentTime(0);
        videoStore.setIsPlaying(false);
        drawFrame(0);
        return;
      }
      videoStore.setCurrentTime(next);
      drawFrame(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      synthRef.current.stop();
    };
  }, [videoStore.isPlaying, videoStore.audioTrack, videoStore.audioVolume]);

  const handleUploadMedia = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          videoStore.addMediaClip('image', file.name.replace(/\.[^.]+$/, ''), reader.result, 4);
          notify('Photo added to timeline');
        }
      };
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      videoStore.addMediaClip('video', file.name.replace(/\.[^.]+$/, ''), url, 5);
      notify('Video clip added as scene');
    } else {
      notify('Please pick a photo or video file');
    }
    event.target.value = '';
  };

  // Export timeline to real downloadable WebM video using MediaRecorder.
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      notify('WebM export is not supported in this browser.');
      return;
    }

    setExporting(true);
    setExportProgress(0);
    videoStore.setIsPlaying(false);

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });

      recorder.start();
      const total = videoStore.totalDuration;
      const startPerf = performance.now();

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsed = (now - startPerf) / 1000;
          if (elapsed >= total) {
            drawFrame(total);
            setExportProgress(100);
            resolve();
            return;
          }
          drawFrame(elapsed);
          setExportProgress(Math.round((elapsed / total) * 100));
          window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await done;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeName =
        videoStore.projectName.trim().replace(/[^a-z0-9-_]+/gi, '-') || 'tintro-video';
      link.download = `${safeName}.webm`;
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      notify('WebM video exported!');
    } catch {
      notify('Could not export video in this browser.');
    } finally {
      setExporting(false);
      setExportProgress(0);
    }
  };

  const selectedClip = videoStore.selectedClip;

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <Link to="/home" className={styles.brand} aria-label="Tintro home">
          <BrandMark size={32} iconSize={16} borderRadius={10} />
          <span>Tintro</span>
        </Link>

        <nav className={styles.modeSwitcher} aria-label="Creative Suite mode">
          <Link to="/studio" className={styles.modeLink}>
            <Sparkles size={13} />
            Design Studio
          </Link>
          <Link to="/studio?panel=adjust" className={styles.modeLink}>
            <SlidersHorizontal size={13} />
            Photo Editor
          </Link>
          <span className={`${styles.modeLink} ${styles.modeLinkActive}`}>
            <Film size={13} />
            Video Maker
          </span>
        </nav>

        <input
          className={styles.projectInput}
          type="text"
          value={videoStore.projectName}
          onChange={(e) => videoStore.setProjectName(e.target.value)}
          aria-label="Video project name"
        />

        <div className={styles.topActions}>
          <div className={styles.ratioGroup} role="group" aria-label="Aspect ratio">
            {(['16:9', '9:16', '1:1', '4:5'] as VideoAspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                className={`${styles.ratioBtn} ${
                  videoStore.aspectRatio === ratio ? styles.ratioBtnActive : ''
                }`}
                onClick={() => videoStore.setAspectRatio(ratio)}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.exportBtn}
            disabled={exporting}
            onClick={handleExportVideo}
          >
            <Download size={14} />
            <span>{exporting ? `Exporting ${exportProgress}%` : 'Export WebM'}</span>
          </button>
        </div>
      </header>

      <div className={styles.workspace}>
        <aside className={styles.rail} aria-label="Video tools">
          {RAIL_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                className={`${styles.railBtn} ${
                  videoStore.activeTab === tab.id ? styles.railBtnActive : ''
                }`}
                onClick={() => videoStore.setActiveTab(tab.id)}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <aside className={styles.sidePanel}>
          <p className={styles.panelEyebrow}>INSHOT VIDEO STUDIO</p>
          {videoStore.activeTab === 'clips' && (
            <>
              <h2>Scenes &amp; Media</h2>
              <p className={styles.panelHint}>
                Upload photos or videos, add scenes, and arrange your timeline.
              </p>

              <input
                ref={mediaInputRef}
                type="file"
                accept="image/*,video/*"
                hidden
                onChange={handleUploadMedia}
              />
              <button
                type="button"
                className={styles.uploadBtn}
                onClick={() => mediaInputRef.current?.click()}
              >
                <Upload size={20} />
                <span>Upload Photo / Video</span>
                <small>PNG, JPG, WEBP, MP4, WebM</small>
              </button>

              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => {
                  videoStore.addSolidClip();
                  notify('Added new title scene');
                }}
              >
                <Plus size={14} /> Add Blank Title Scene
              </button>

              {selectedClip && (
                <>
                  <div className={styles.field} style={{ marginTop: 18 }}>
                    <label>
                      <span>Clip Duration</span>
                      <strong>{selectedClip.durationSec.toFixed(1)}s</strong>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={selectedClip.durationSec}
                      onChange={(e) =>
                        videoStore.updateSelectedClip({
                          durationSec: Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className={styles.row2}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => videoStore.moveSelectedClip(-1)}
                    >
                      <ArrowLeft size={13} /> Move Left
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => videoStore.moveSelectedClip(1)}
                    >
                      Move Right <ArrowRight size={13} />
                    </button>
                  </div>

                  <div className={styles.row2}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={() => videoStore.duplicateSelectedClip()}
                    >
                      <Copy size={13} /> Duplicate
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      disabled={videoStore.clips.length <= 1}
                      onClick={() => videoStore.deleteSelectedClip()}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {videoStore.activeTab === 'text' && selectedClip && (
            <>
              <h2>Text &amp; Fonts</h2>
              <p className={styles.panelHint}>
                Style scene captions with {FONT_OPTIONS.length} InShot &amp;
                Google fonts, sizes, outlines, and highlight pills.
              </p>

              <div className={styles.field}>
                <label htmlFor="clipTitle">Main Title</label>
                <input
                  id="clipTitle"
                  type="text"
                  value={selectedClip.title}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({ title: e.target.value })
                  }
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="clipSubtitle">Subtitle</label>
                <input
                  id="clipSubtitle"
                  type="text"
                  value={selectedClip.subtitle}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({ subtitle: e.target.value })
                  }
                />
              </div>

              <div className={styles.subSectionTitle}>
                Fonts ({FONT_OPTIONS.length})
              </div>

              <div className={styles.field}>
                <input
                  type="search"
                  placeholder="Search fonts (Anton, Pacifico, Playfair...)"
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  aria-label="Search video fonts"
                />
              </div>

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
                      (selectedClip.fontFamily ?? 'Outfit') === font.name
                        ? styles.fontCardActive
                        : ''
                    }`}
                    onClick={() => {
                      videoStore.updateSelectedClip({ fontFamily: font.name });
                      void ensureFontLoaded(font.name).then(() =>
                        drawFrame(videoStore.currentTime),
                      );
                    }}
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

              <div className={styles.subSectionTitle}>Size &amp; Format</div>

              <div className={styles.field}>
                <label>
                  <span>Font Size</span>
                  <strong>{selectedClip.fontSize}px</strong>
                </label>
                <input
                  type="range"
                  min={18}
                  max={140}
                  value={selectedClip.fontSize}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({
                      fontSize: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className={styles.field}>
                <label>
                  <span>Letter Spacing</span>
                  <strong>{selectedClip.letterSpacing ?? 0}px</strong>
                </label>
                <input
                  type="range"
                  min={-2}
                  max={18}
                  step={0.5}
                  value={selectedClip.letterSpacing ?? 0}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({
                      letterSpacing: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className={styles.row3} style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className={`${styles.toggleChip} ${
                    (selectedClip.fontWeight ?? '800') !== '400'
                      ? styles.toggleChipActive
                      : ''
                  }`}
                  onClick={() =>
                    videoStore.updateSelectedClip({
                      fontWeight:
                        (selectedClip.fontWeight ?? '800') === '400'
                          ? '800'
                          : '400',
                    })
                  }
                  title="Bold"
                >
                  <Bold size={13} />
                </button>
                <button
                  type="button"
                  className={`${styles.toggleChip} ${
                    selectedClip.fontStyle === 'italic'
                      ? styles.toggleChipActive
                      : ''
                  }`}
                  onClick={() =>
                    videoStore.updateSelectedClip({
                      fontStyle:
                        selectedClip.fontStyle === 'italic'
                          ? 'normal'
                          : 'italic',
                    })
                  }
                  title="Italic"
                >
                  <Italic size={13} />
                </button>
                <button
                  type="button"
                  className={`${styles.toggleChip} ${
                    selectedClip.textUppercase ? styles.toggleChipActive : ''
                  }`}
                  onClick={() =>
                    videoStore.updateSelectedClip({
                      textUppercase: !selectedClip.textUppercase,
                    })
                  }
                  title="Uppercase"
                >
                  AA
                </button>
              </div>

              <div className={styles.row3} style={{ marginBottom: 12 }}>
                {(['left', 'center', 'right'] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    className={`${styles.toggleChip} ${
                      (selectedClip.textAlign ?? 'center') === al
                        ? styles.toggleChipActive
                        : ''
                    }`}
                    onClick={() =>
                      videoStore.updateSelectedClip({ textAlign: al })
                    }
                    title={`Align ${al}`}
                  >
                    {al === 'left' ? (
                      <AlignLeft size={13} />
                    ) : al === 'center' ? (
                      <AlignCenter size={13} />
                    ) : (
                      <AlignRight size={13} />
                    )}
                  </button>
                ))}
              </div>

              <div className={styles.field}>
                <label htmlFor="clipPos">Position</label>
                <select
                  id="clipPos"
                  value={selectedClip.textPosition}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({
                      textPosition: e.target.value as VideoTextPosition,
                    })
                  }
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="clipColor">Text Color</label>
                <input
                  id="clipColor"
                  type="color"
                  value={selectedClip.textColor}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({ textColor: e.target.value })
                  }
                />
              </div>

              <div className={styles.field}>
                <label>
                  <span>Text Outline</span>
                  <strong>{selectedClip.textStrokeWidth ?? 0}px</strong>
                </label>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={selectedClip.textStrokeWidth ?? 0}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({
                      textStrokeWidth: Number(e.target.value),
                    })
                  }
                />
              </div>

              {(selectedClip.textStrokeWidth ?? 0) > 0 && (
                <div className={styles.field}>
                  <label htmlFor="clipStrokeColor">Outline Color</label>
                  <input
                    id="clipStrokeColor"
                    type="color"
                    value={selectedClip.textStrokeColor ?? '#111827'}
                    onChange={(e) =>
                      videoStore.updateSelectedClip({
                        textStrokeColor: e.target.value,
                      })
                    }
                  />
                </div>
              )}

              <div className={styles.row2}>
                <button
                  type="button"
                  className={`${styles.toggleChip} ${
                    selectedClip.textBgEnabled ? styles.toggleChipActive : ''
                  }`}
                  onClick={() =>
                    videoStore.updateSelectedClip({
                      textBgEnabled: !selectedClip.textBgEnabled,
                      textBgColor: selectedClip.textBgColor ?? '#252b42',
                    })
                  }
                >
                  BG Box
                </button>
                <button
                  type="button"
                  className={`${styles.toggleChip} ${
                    selectedClip.textShadow !== false
                      ? styles.toggleChipActive
                      : ''
                  }`}
                  onClick={() =>
                    videoStore.updateSelectedClip({
                      textShadow: selectedClip.textShadow === false,
                    })
                  }
                >
                  Shadow
                </button>
              </div>

              {selectedClip.textBgEnabled && (
                <div className={styles.field} style={{ marginTop: 10 }}>
                  <label htmlFor="clipBgColor">Caption Box Color</label>
                  <input
                    id="clipBgColor"
                    type="color"
                    value={selectedClip.textBgColor ?? '#252b42'}
                    onChange={(e) =>
                      videoStore.updateSelectedClip({
                        textBgColor: e.target.value,
                      })
                    }
                  />
                </div>
              )}
            </>
          )}

          {videoStore.activeTab === 'filters' && selectedClip && (
            <>
              <h2>Color Grading</h2>
              <p className={styles.panelHint}>
                Apply cinematic color grades to the selected clip.
              </p>

              <div className={styles.filterGrid}>
                {(Object.keys(VIDEO_FILTER_CSS) as VideoFilterId[]).map((id) => {
                  const cfg = VIDEO_FILTER_CSS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`${styles.filterCard} ${
                        selectedClip.filter === id ? styles.filterCardActive : ''
                      }`}
                      onClick={() => videoStore.updateSelectedClip({ filter: id })}
                    >
                      <span
                        className={styles.filterSwatch}
                        style={{ background: cfg.swatch }}
                      />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {videoStore.activeTab === 'motion' && selectedClip && (
            <>
              <h2>Transitions &amp; Motion</h2>
              <p className={styles.panelHint}>
                Add smooth InShot-style transitions and gentle zoom motion.
              </p>

              <div className={styles.field}>
                <label htmlFor="clipTransition">Intro Transition</label>
                <select
                  id="clipTransition"
                  value={selectedClip.transition}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({
                      transition: e.target.value as VideoTransition,
                    })
                  }
                >
                  <option value="none">None (Hard Cut)</option>
                  <option value="fade">Cross Fade</option>
                  <option value="zoom">Zoom In</option>
                  <option value="slide-left">Slide Left</option>
                </select>
              </div>

              <label className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={selectedClip.kenBurns}
                  onChange={(e) =>
                    videoStore.updateSelectedClip({ kenBurns: e.target.checked })
                  }
                />
                Ken Burns slow zoom motion
              </label>
            </>
          )}

          {videoStore.activeTab === 'audio' && (
            <>
              <h2>Music Mood Track</h2>
              <p className={styles.panelHint}>
                Built-in royalty-free Web Audio synth loops — plays smoothly in
                browser preview with zero external links.
              </p>

              {AUDIO_TRACKS.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  className={`${styles.audioCard} ${
                    videoStore.audioTrack === track.id ? styles.audioCardActive : ''
                  }`}
                  onClick={() => videoStore.setAudioTrack(track.id)}
                >
                  <span>{track.label}</span>
                  <small className={styles.audioBpm}>{track.bpm}</small>
                </button>
              ))}

              <div className={styles.field} style={{ marginTop: 14 }}>
                <label>
                  <span>Volume</span>
                  <strong>{Math.round(videoStore.audioVolume * 100)}%</strong>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(videoStore.audioVolume * 100)}
                  onChange={(e) =>
                    videoStore.setAudioVolume(Number(e.target.value) / 100)
                  }
                />
              </div>
            </>
          )}
        </aside>

        <section className={styles.stage}>
          <div className={styles.stageFrame}>
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className={styles.previewCanvas}
              aria-label="Video preview canvas"
            />
          </div>
          <p className={styles.stageCaption}>
            {dims.label} · {dims.tag} ({dims.width} × {dims.height}px) ·{' '}
            {videoStore.clips.length} scenes
          </p>

          {exporting && (
            <div className={styles.exportOverlay}>
              Rendering WebM video frames… {exportProgress}%
            </div>
          )}
        </section>
      </div>

      <footer className={styles.timeline}>
        <div className={styles.transport}>
          <div className={styles.transportLeft}>
            <button
              type="button"
              className={styles.iconBtn}
              title="Restart"
              onClick={() => {
                videoStore.setIsPlaying(false);
                videoStore.setCurrentTime(0);
              }}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className={styles.playBtn}
              title={videoStore.isPlaying ? 'Pause' : 'Play'}
              onClick={() => {
                if (videoStore.currentTime >= videoStore.totalDuration) {
                  videoStore.setCurrentTime(0);
                }
                videoStore.setIsPlaying(!videoStore.isPlaying);
              }}
            >
              {videoStore.isPlaying ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <span className={styles.timecode}>
              {formatTime(videoStore.currentTime)} /{' '}
              {formatTime(videoStore.totalDuration)}
            </span>
          </div>

          <div className={styles.transportRight}>
            <span className={styles.audioStatus}>
              Audio: <strong>{videoStore.audioTrack}</strong>
            </span>
          </div>
        </div>

        <div className={styles.tracksArea}>
          <input
            type="range"
            min={0}
            max={Math.max(0.1, videoStore.totalDuration)}
            step={0.05}
            value={videoStore.currentTime}
            onChange={(e) => {
              videoStore.setIsPlaying(false);
              videoStore.setCurrentTime(Number(e.target.value));
            }}
            className={styles.scrubber}
            aria-label="Timeline playhead scrubber"
          />

          <div className={styles.trackRow}>
            <span className={styles.trackLabel}>Video</span>
            <div className={styles.trackLane}>
              {videoStore.clips.map((clip) => (
                <button
                  key={clip.id}
                  type="button"
                  style={{ flexGrow: clip.durationSec }}
                  className={`${styles.clipCard} ${
                    videoStore.selectedClipId === clip.id
                      ? styles.clipCardActive
                      : ''
                  }`}
                  onClick={() => videoStore.selectClip(clip.id)}
                >
                  {clip.mediaType === 'image' && clip.src && (
                    <img
                      src={clip.src}
                      alt={clip.title}
                      className={styles.clipThumb}
                      style={{
                        filter: VIDEO_FILTER_CSS[clip.filter]?.css ?? 'none',
                      }}
                    />
                  )}
                  <div className={styles.clipMeta}>
                    <strong>{clip.title || 'Untitled scene'}</strong>
                    <span>
                      {clip.durationSec.toFixed(1)}s · {clip.transition}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className={styles.trackRow}>
            <span className={styles.trackLabel}>Text</span>
            <div className={styles.trackLane}>
              {videoStore.clips.map((clip) => (
                <div
                  key={`txt-${clip.id}`}
                  style={{ flexGrow: clip.durationSec }}
                  className={styles.textLanePill}
                >
                  {clip.title || '(No title)'}
                </div>
              ))}
            </div>
          </div>

          <div className={styles.trackRow}>
            <span className={styles.trackLabel}>Audio</span>
            <div className={styles.audioLaneBar}>
              <span>
                ♫ {AUDIO_TRACKS.find((t) => t.id === videoStore.audioTrack)?.label}
              </span>
              <span>▁▃▅▂▆▄▇▃▅▂▇▄▃▅▇▂▆▄▁▃▆▄▇▂▅</span>
            </div>
          </div>
        </div>
      </footer>

      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
});

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { observer } from 'mobx-react-lite';
import type {
  CanvasElement,
  ResizeHandlePosition,
  ShapeCanvasElement,
} from '../types/design';
import { getFontCssFamily } from '../data/fonts';
import { buildCssFilter, getTemperatureOverlayColor } from '../utils/filters';
import styles from '../pages/StudioPage.module.css';

interface CanvasElementViewProps {
  element: CanvasElement;
  selected: boolean;
  editing: boolean;
  interactive: boolean;
  onStartDrag: (
    event: ReactPointerEvent<HTMLElement>,
    element: CanvasElement,
  ) => void;
  onStartResize: (
    event: ReactPointerEvent<HTMLSpanElement>,
    element: CanvasElement,
    handle: ResizeHandlePosition,
  ) => void;
  onDoubleClickText: (id: string) => void;
  onFinishEditText: (id: string, nextText: string) => void;
}

const HANDLES: ResizeHandlePosition[] = ['nw', 'ne', 'sw', 'se'];

function renderVectorShape(element: ShapeCanvasElement) {
  if (element.shape === 'triangle') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.shapeSvg}>
        <polygon points="50,2 98,98 2,98" fill={element.color} />
      </svg>
    );
  }
  if (element.shape === 'diamond') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.shapeSvg}>
        <polygon points="50,2 98,50 50,98 2,50" fill={element.color} />
      </svg>
    );
  }
  if (element.shape === 'star') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.shapeSvg}>
        <polygon
          points="50,4 62,36 96,38 69,59 78,92 50,73 22,92 31,59 4,38 38,36"
          fill={element.color}
        />
      </svg>
    );
  }
  return null;
}

export const CanvasElementView = observer(function CanvasElementView({
  element,
  selected,
  editing,
  interactive,
  onStartDrag,
  onStartResize,
  onDoubleClickText,
  onFinishEditText,
}: CanvasElementViewProps) {
  const textRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (editing && textRef.current) {
      textRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(textRef.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [editing]);

  if (element.visible === false) {
    return null;
  }

  const classNames = [
    styles.designElement,
    element.type === 'text'
      ? styles.textElement
      : element.type === 'image'
        ? styles.imageElement
        : styles.shapeElement,
    selected && interactive ? styles.elementSelected : '',
    element.locked ? styles.elementLocked : '',
  ]
    .filter(Boolean)
    .join(' ');

  const transformParts: string[] = [];
  if (element.rotation) transformParts.push(`rotate(${element.rotation}deg)`);
  if (element.flipX) transformParts.push('scaleX(-1)');
  if (element.flipY) transformParts.push('scaleY(-1)');

  const baseStyle = {
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    opacity: element.opacity,
    zIndex: element.zIndex,
    transform: transformParts.length ? transformParts.join(' ') : undefined,
    mixBlendMode: (element.blendMode && element.blendMode !== 'normal'
      ? element.blendMode
      : undefined) as React.CSSProperties['mixBlendMode'],
    pointerEvents: interactive ? undefined : ('none' as const),
  };

  if (element.type === 'image') {
    const cssFilter = buildCssFilter(element.filters);
    const radius = element.borderRadius ?? 10;
    const borderWidth = element.borderWidth ?? 0;
    const borderColor = element.borderColor ?? '#ffffff';
    const vignette = element.filters?.vignette ?? 0;
    const tempOverlay = getTemperatureOverlayColor(element.filters?.temperature ?? 0);
    return (
      <div
        className={classNames}
        style={{
          ...baseStyle,
          borderRadius: `${radius}px`,
          border: borderWidth > 0 ? `${borderWidth}px solid ${borderColor}` : undefined,
          boxSizing: 'border-box',
          boxShadow: element.shadow
            ? '0 14px 36px rgba(24, 18, 52, 0.32)'
            : undefined,
        }}
        onPointerDown={(e) => onStartDrag(e, element)}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: `${Math.max(0, radius - borderWidth)}px`,
            overflow: 'hidden',
          }}
        >
          <img
            src={element.src}
            alt={element.label}
            className={styles.imageFill}
            style={{
              filter: cssFilter,
              objectFit: element.objectFit ?? 'cover',
              borderRadius: 0,
            }}
            draggable={false}
          />
          {tempOverlay && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                background: tempOverlay,
                mixBlendMode: 'soft-light',
                pointerEvents: 'none',
              }}
            />
          )}
          {vignette > 0 && (
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                background: `radial-gradient(circle at center, transparent 42%, rgba(10, 12, 24, ${(
                  (vignette / 100) *
                  0.82
                ).toFixed(3)}) 100%)`,
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
        {selected &&
          interactive &&
          !element.locked &&
          HANDLES.map((pos) => (
            <span
              key={pos}
              className={`${styles.resizeHandle} ${styles[`handle_${pos}`]}`}
              onPointerDown={(e) => onStartResize(e, element, pos)}
            />
          ))}
      </div>
    );
  }

  if (element.type === 'shape') {
    const isVector =
      element.shape === 'triangle' ||
      element.shape === 'diamond' ||
      element.shape === 'star';

    return (
      <div
        className={classNames}
        style={{
          ...baseStyle,
          backgroundColor: isVector ? 'transparent' : element.color,
          borderRadius:
            element.shape === 'circle'
              ? '50%'
              : element.shape === 'line'
                ? '10px'
                : element.shape === 'rounded'
                  ? '26px'
                  : '8px',
          filter:
            isVector && element.shadow
              ? 'drop-shadow(0 12px 24px rgba(24, 18, 52, 0.3))'
              : undefined,
          boxShadow:
            !isVector && element.shadow
              ? '0 12px 30px rgba(24, 18, 52, 0.28)'
              : undefined,
        }}
        onPointerDown={(e) => onStartDrag(e, element)}
      >
        {isVector && renderVectorShape(element)}
        {selected &&
          interactive &&
          !element.locked &&
          HANDLES.map((pos) => (
            <span
              key={pos}
              className={`${styles.resizeHandle} ${styles[`handle_${pos}`]}`}
              onPointerDown={(e) => onStartResize(e, element, pos)}
            />
          ))}
      </div>
    );
  }

  const strokeWidth = element.textStrokeWidth ?? 0;
  return (
    <div
      className={classNames}
      style={{
        ...baseStyle,
        fontFamily: getFontCssFamily(element.fontFamily),
        fontSize: `${element.fontSize}px`,
        fontWeight: element.fontWeight,
        fontStyle: element.fontStyle,
        color: element.color,
        textAlign: element.textAlign,
        lineHeight: element.lineHeight,
        letterSpacing: element.letterSpacing ? `${element.letterSpacing}px` : undefined,
        textTransform: element.textTransform && element.textTransform !== 'none'
          ? element.textTransform
          : undefined,
        textDecoration: element.textDecoration && element.textDecoration !== 'none'
          ? element.textDecoration
          : undefined,
        backgroundColor: element.textBgEnabled
          ? element.textBgColor || '#ffffff'
          : undefined,
        borderRadius: element.textBgEnabled ? '10px' : undefined,
        padding: element.textBgEnabled ? '8px 14px' : undefined,
        WebkitTextStroke:
          strokeWidth > 0
            ? `${strokeWidth}px ${element.textStrokeColor || '#252b42'}`
            : undefined,
        paintOrder: strokeWidth > 0 ? 'stroke fill' : undefined,
        textShadow: element.shadow
          ? '0 6px 20px rgba(15, 16, 36, 0.42)'
          : undefined,
      }}
      onPointerDown={(e) => {
        if (!editing) {
          onStartDrag(e, element);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClickText(element.id);
      }}
    >
      <div
        ref={textRef}
        className={styles.textInner}
        contentEditable={editing}
        suppressContentEditableWarning
        onBlur={(e) => {
          if (editing) {
            onFinishEditText(element.id, e.currentTarget.innerText);
          }
        }}
      >
        {element.text}
      </div>

      {selected &&
        interactive &&
        !element.locked &&
        HANDLES.map((pos) => (
          <span
            key={pos}
            className={`${styles.resizeHandle} ${styles[`handle_${pos}`]}`}
            onPointerDown={(e) => onStartResize(e, element, pos)}
          />
        ))}
    </div>
  );
});

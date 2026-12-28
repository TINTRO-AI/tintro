import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { observer } from 'mobx-react-lite';
import type {
  CanvasElement,
  ResizeHandlePosition,
  ShapeCanvasElement,
} from '../types/design';
import { buildCssFilter } from '../utils/filters';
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
    return (
      <div
        className={classNames}
        style={{
          ...baseStyle,
          borderRadius: `${radius}px`,
          boxShadow: element.shadow
            ? '0 14px 36px rgba(24, 18, 52, 0.32)'
            : undefined,
        }}
        onPointerDown={(e) => onStartDrag(e, element)}
      >
        <img
          src={element.src}
          alt={element.label}
          className={styles.imageFill}
          style={{ filter: cssFilter }}
          draggable={false}
        />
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

  return (
    <div
      className={classNames}
      style={{
        ...baseStyle,
        fontFamily: element.fontFamily,
        fontSize: `${element.fontSize}px`,
        fontWeight: element.fontWeight,
        fontStyle: element.fontStyle,
        color: element.color,
        textAlign: element.textAlign,
        lineHeight: element.lineHeight,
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

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { observer } from 'mobx-react-lite';
import type { CanvasElement, ResizeHandlePosition } from '../types/design';
import styles from '../pages/StudioPage.module.css';

interface CanvasElementViewProps {
  element: CanvasElement;
  selected: boolean;
  editing: boolean;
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

export const CanvasElementView = observer(function CanvasElementView({
  element,
  selected,
  editing,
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

  const classNames = [
    styles.designElement,
    element.type === 'text'
      ? styles.textElement
      : element.type === 'image'
        ? styles.imageElement
        : styles.shapeElement,
    selected ? styles.elementSelected : '',
    element.locked ? styles.elementLocked : '',
  ]
    .filter(Boolean)
    .join(' ');

  const baseStyle = {
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    opacity: element.opacity,
    zIndex: element.zIndex,
  };

  if (element.type === 'image') {
    return (
      <div
        className={classNames}
        style={baseStyle}
        onPointerDown={(e) => onStartDrag(e, element)}
      >
        <img
          src={element.src}
          alt={element.label}
          className={styles.imageFill}
          draggable={false}
        />
        {selected &&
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
    return (
      <div
        className={classNames}
        style={{
          ...baseStyle,
          backgroundColor: element.color,
          borderRadius:
            element.shape === 'circle'
              ? '50%'
              : element.shape === 'line'
                ? '10px'
                : '8px',
        }}
        onPointerDown={(e) => onStartDrag(e, element)}
      >
        {selected &&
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

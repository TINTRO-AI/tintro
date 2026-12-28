import type { CanvasElement, ShapeCanvasElement } from '../types/design';
import { ensureFontLoaded, getFontCssFamily } from '../data/fonts';
import { buildCssFilter, getTemperatureOverlayColor } from './filters';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  el: ShapeCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = el.color;
  switch (el.shape) {
    case 'circle':
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'line':
      drawRoundedRectPath(ctx, x, y, w, h, h / 2);
      ctx.fill();
      break;
    case 'rounded':
      drawRoundedRectPath(ctx, x, y, w, h, Math.min(28, w * 0.16, h * 0.16));
      ctx.fill();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();
      break;
    case 'diamond':
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'star': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const outer = Math.min(w, h) / 2;
      const inner = outer * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      drawRoundedRectPath(ctx, x, y, w, h, 8);
      ctx.fill();
      break;
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const result: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    if (!para) {
      result.push('');
      continue;
    }
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        result.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

/**
 * Native HTML5 Canvas 2D exporter for crisp 2x PNG/JPEG output that accurately
 * preserves Photoshop-style image filters, blend modes, rotation, flip, shadows,
 * rounded corners, and vector shapes.
 */
export async function exportDesignToDataUrl(params: {
  width: number;
  height: number;
  scale?: number;
  background: string;
  elements: CanvasElement[];
  format?: 'image/png' | 'image/jpeg';
}): Promise<string> {
  const scale = params.scale ?? 2;
  const format = params.format ?? 'image/png';

  const canvas = document.createElement('canvas');
  canvas.width = params.width * scale;
  canvas.height = params.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.scale(scale, scale);
  ctx.fillStyle = params.background || '#ffffff';
  ctx.fillRect(0, 0, params.width, params.height);

  const ordered = [...params.elements]
    .filter((el) => el.visible !== false)
    .sort((a, b) => a.zIndex - b.zIndex);

  for (const el of ordered) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));
    const blend = el.blendMode ?? 'normal';
    ctx.globalCompositeOperation =
      blend === 'normal' ? 'source-over' : (blend as GlobalCompositeOperation);

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    if (el.rotation) {
      ctx.rotate((el.rotation * Math.PI) / 180);
    }
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);

    if (el.shadow) {
      ctx.shadowColor = 'rgba(26, 20, 56, 0.28)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 10;
    }

    const x = -el.width / 2;
    const y = -el.height / 2;

    if (el.type === 'shape') {
      drawShape(ctx, el, x, y, el.width, el.height);
    } else if (el.type === 'image') {
      try {
        const img = await loadImage(el.src);
        const borderWidth = el.borderWidth ?? 0;
        const radius = el.borderRadius ?? 10;
        const innerX = x + borderWidth;
        const innerY = y + borderWidth;
        const innerW = Math.max(1, el.width - borderWidth * 2);
        const innerH = Math.max(1, el.height - borderWidth * 2);

        if (borderWidth > 0) {
          ctx.fillStyle = el.borderColor ?? '#ffffff';
          drawRoundedRectPath(ctx, x, y, el.width, el.height, radius);
          ctx.fill();
        }

        ctx.save();
        ctx.filter = buildCssFilter(el.filters);
        const innerRadius = Math.max(0, radius - borderWidth);
        if (innerRadius > 0) {
          drawRoundedRectPath(ctx, innerX, innerY, innerW, innerH, innerRadius);
          ctx.clip();
        } else {
          ctx.beginPath();
          ctx.rect(innerX, innerY, innerW, innerH);
          ctx.clip();
        }

        const imgRatio = img.width / img.height;
        const boxRatio = innerW / innerH;
        if (el.objectFit === 'contain') {
          let dw = innerW;
          let dh = innerH;
          if (imgRatio > boxRatio) {
            dh = innerW / imgRatio;
          } else {
            dw = innerH * imgRatio;
          }
          ctx.drawImage(
            img,
            innerX + (innerW - dw) / 2,
            innerY + (innerH - dh) / 2,
            dw,
            dh,
          );
        } else {
          let sx = 0;
          let sy = 0;
          let sw = img.width;
          let sh = img.height;
          if (imgRatio > boxRatio) {
            sw = img.height * boxRatio;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / boxRatio;
            sy = (img.height - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, innerX, innerY, innerW, innerH);
        }

        ctx.filter = 'none';
        const tempOverlay = getTemperatureOverlayColor(el.filters?.temperature ?? 0);
        if (tempOverlay) {
          ctx.globalCompositeOperation = 'soft-light';
          ctx.fillStyle = tempOverlay;
          ctx.fillRect(innerX, innerY, innerW, innerH);
          ctx.globalCompositeOperation =
            blend === 'normal' ? 'source-over' : (blend as GlobalCompositeOperation);
        }

        const vignette = el.filters?.vignette ?? 0;
        if (vignette > 0) {
          const cxInner = innerX + innerW / 2;
          const cyInner = innerY + innerH / 2;
          const maxR = Math.hypot(innerW / 2, innerH / 2);
          const vGrad = ctx.createRadialGradient(
            cxInner,
            cyInner,
            maxR * 0.42,
            cxInner,
            cyInner,
            maxR,
          );
          vGrad.addColorStop(0, 'rgba(10, 12, 24, 0)');
          vGrad.addColorStop(
            1,
            `rgba(10, 12, 24, ${((vignette / 100) * 0.82).toFixed(3)})`,
          );
          ctx.fillStyle = vGrad;
          ctx.fillRect(innerX, innerY, innerW, innerH);
        }
        ctx.restore();
      } catch {
        // Skip broken image gracefully
      }
    } else if (el.type === 'text') {
      await ensureFontLoaded(el.fontFamily);
      const displayText =
        el.textTransform === 'uppercase'
          ? el.text.toUpperCase()
          : el.textTransform === 'lowercase'
            ? el.text.toLowerCase()
            : el.textTransform === 'capitalize'
              ? el.text.replace(/\b\w/g, (m) => m.toUpperCase())
              : el.text;

      if (el.textBgEnabled) {
        ctx.save();
        ctx.fillStyle = el.textBgColor || '#ffffff';
        drawRoundedRectPath(ctx, x, y, el.width, el.height, 10);
        ctx.fill();
        ctx.restore();
      }

      const padX = el.textBgEnabled ? 14 : 4;
      const padY = el.textBgEnabled ? 8 : 4;
      ctx.font = `${el.fontStyle} ${el.fontWeight} ${el.fontSize}px ${getFontCssFamily(el.fontFamily)}`;
      ctx.textBaseline = 'top';
      if ('letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing =
          `${el.letterSpacing ?? 0}px`;
      }
      const lines = wrapTextLines(ctx, displayText, Math.max(20, el.width - padX * 2));
      const linePx = el.fontSize * el.lineHeight;
      ctx.textAlign = el.textAlign;
      const anchorX =
        el.textAlign === 'center'
          ? 0
          : el.textAlign === 'right'
            ? el.width / 2 - padX
            : x + padX;
      const strokeW = el.textStrokeWidth ?? 0;
      lines.forEach((line, idx) => {
        const ly = y + padY + idx * linePx;
        if (strokeW > 0) {
          ctx.lineWidth = strokeW * 2;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = el.textStrokeColor || '#252b42';
          ctx.strokeText(line, anchorX, ly);
        }
        ctx.fillStyle = el.color;
        ctx.fillText(line, anchorX, ly);
      });
    }

    ctx.restore();
  }

  return canvas.toDataURL(format, 0.94);
}

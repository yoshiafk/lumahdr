import { useEffect, useRef } from 'react';
import type { LedCoord, LedLayoutConfig, RgbColor } from '../api/types';
import { classifyLedCoords } from '../utils/ledLayout';

export interface LivePreviewCanvasProps {
  layout: LedLayoutConfig;
  ledCoords?: LedCoord[];
  leds: RgbColor[];
  showNumbers?: boolean;
  poweredOn?: boolean;
  label?: string;
}

interface LedRect {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  disabled?: boolean;
}

function computeLedRectsFromCoords(coords: LedCoord[], width: number, height: number): LedRect[] {
  const pad = 12;
  const thick = Math.max(10, Math.min(18, Math.round(Math.min(width, height) * 0.055)));
  const innerW = Math.max(60, width - pad * 2);
  const innerH = Math.max(60, height - pad * 2);
  const vertStart = pad + thick;
  const vertSpan = Math.max(20, innerH - thick * 2);

  const classified = classifyLedCoords(coords);
  const rects: LedRect[] = [];

  for (const item of classified.top) {
    const c = item.coord;
    rects.push({
      index: item.index,
      x: pad + c.hmin * innerW + 1,
      y: pad,
      w: Math.max(2, (c.hmax - c.hmin) * innerW - 2),
      h: thick,
      disabled: c.disabled,
    });
  }
  for (const item of classified.right) {
    const c = item.coord;
    rects.push({
      index: item.index,
      x: width - pad - thick,
      y: vertStart + c.vmin * vertSpan + 1,
      w: thick,
      h: Math.max(2, (c.vmax - c.vmin) * vertSpan - 2),
      disabled: c.disabled,
    });
  }
  for (const item of classified.bottom) {
    const c = item.coord;
    rects.push({
      index: item.index,
      x: pad + c.hmin * innerW + 1,
      y: height - pad - thick,
      w: Math.max(2, (c.hmax - c.hmin) * innerW - 2),
      h: thick,
      disabled: c.disabled,
    });
  }
  for (const item of classified.left) {
    const c = item.coord;
    rects.push({
      index: item.index,
      x: pad,
      y: vertStart + c.vmin * vertSpan + 1,
      w: thick,
      h: Math.max(2, (c.vmax - c.vmin) * vertSpan - 2),
      disabled: c.disabled,
    });
  }

  return rects;
}

export function computeLedRects(
  layout: LedLayoutConfig,
  width: number,
  height: number,
): Array<{ index: number; x: number; y: number; w: number; h: number }> {
  const pad = 12;
  const thick = Math.max(10, Math.min(18, Math.round(Math.min(width, height) * 0.055)));
  const innerW = Math.max(60, width - pad * 2);
  const innerH = Math.max(60, height - pad * 2);
  const gap = Math.max(0, Math.min(layout.gap, Math.floor(layout.bottom / 2)));

  const segs: Array<{ x: number; y: number; w: number; h: number }> = [];

  const topCount = Math.max(0, layout.top);
  const rightCount = Math.max(0, layout.right);
  const bottomCount = Math.max(0, layout.bottom);
  const leftCount = Math.max(0, layout.left);

  // Build clockwise starting top-left
  if (topCount > 0) {
    const step = innerW / topCount;
    for (let i = 0; i < topCount; i++) {
      segs.push({ x: pad + i * step + 1, y: pad, w: Math.max(2, step - 2), h: thick });
    }
  }
  if (rightCount > 0) {
    const step = (innerH - thick * 2) / rightCount;
    for (let i = 0; i < rightCount; i++) {
      segs.push({ x: width - pad - thick, y: pad + thick + i * step + 1, w: thick, h: Math.max(2, step - 2) });
    }
  }
  if (bottomCount > 0) {
    const totalSlots = bottomCount + gap;
    const step = innerW / totalSlots;
    const leftSide = Math.ceil(bottomCount / 2);
    const rightSide = bottomCount - leftSide;
    // Right to left along bottom
    for (let i = 0; i < rightSide; i++) {
      const slot = totalSlots - 1 - i;
      segs.push({ x: pad + slot * step + 1, y: height - pad - thick, w: Math.max(2, step - 2), h: thick });
    }
    for (let i = 0; i < leftSide; i++) {
      const slot = leftSide - 1 - i;
      segs.push({ x: pad + slot * step + 1, y: height - pad - thick, w: Math.max(2, step - 2), h: thick });
    }
  }
  if (leftCount > 0) {
    const step = (innerH - thick * 2) / leftCount;
    for (let i = leftCount - 1; i >= 0; i--) {
      segs.push({ x: pad, y: pad + thick + i * step + 1, w: thick, h: Math.max(2, step - 2) });
    }
  }

  let ordered = segs;
  if (layout.direction === 'counter-clockwise') {
    ordered = [...segs].reverse();
  }
  return ordered.map((s, index) => ({ index, ...s }));
}

export function LivePreviewCanvas({
  layout,
  ledCoords,
  leds,
  showNumbers = false,
  poweredOn = true,
  label = 'Live LED perimeter preview',
}: LivePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#0D1015';
    ctx.fillRect(0, 0, width, height);

    // Subtle TV/monitor frame in center
    ctx.fillStyle = '#151A22';
    ctx.strokeStyle = '#303948';
    ctx.lineWidth = 1.5;
    ctx.fillRect(38, 38, width - 76, height - 76);
    ctx.strokeRect(38, 38, width - 76, height - 76);

    ctx.fillStyle = '#A3B1C6';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const hasCoords = Boolean(ledCoords && ledCoords.length > 0);
    const total = hasCoords
      ? ledCoords!.length
      : layout.top + layout.right + layout.bottom + layout.left;
    ctx.fillText(poweredOn ? `${total} LEDs active` : 'LED output paused', width / 2, height / 2);

    const rects: LedRect[] = hasCoords
      ? computeLedRectsFromCoords(ledCoords!, width, height)
      : computeLedRects(layout, width, height);
    for (const r of rects) {
      const c = r.disabled
        ? { r: 30, g: 32, b: 40 }
        : poweredOn && leds.length > 0
          ? leds[r.index % leds.length]
          : { r: 44, g: 52, b: 64 };
      ctx.fillStyle = `rgb(${c.r}, ${c.g}, ${c.b})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);

      if (showNumbers && r.index % Math.max(1, Math.floor(rects.length / 24)) === 0) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 9px ui-monospace, monospace';
        ctx.fillText(String(r.index), r.x + r.w / 2, r.y + r.h / 2);
      }
    }
  }, [layout, ledCoords, leds, showNumbers, poweredOn]);

  return (
    <div className="preview-canvas-wrap">
      <canvas
        ref={canvasRef}
        className="preview-canvas"
        width={640}
        height={360}
        role="img"
        aria-label={label}
      />
    </div>
  );
}

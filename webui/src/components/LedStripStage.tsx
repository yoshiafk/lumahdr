import { useMemo, useState } from 'react';
import type { LedCoord, LedLayoutConfig, RgbColor } from '../api/types';
import { classifyLedCoords } from '../utils/ledLayout';

export interface LedStripStageProps {
  layout: LedLayoutConfig;
  ledCoords?: LedCoord[];
  leds: RgbColor[];
  poweredOn: boolean;
  modeLabel: string;
  totalLeds: number;
}

interface LedNode {
  index: number;
  edge: 'Top' | 'Right' | 'Bottom' | 'Left';
  color: RgbColor;
  isGap?: boolean;
}

function toHex(c: RgbColor): string {
  return (
    '#' +
    [c.r, c.g, c.b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function avgColor(list: RgbColor[]): string {
  if (list.length === 0) return 'rgb(38, 40, 48)';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const c of list) {
    r += c.r;
    g += c.g;
    b += c.b;
  }
  const n = list.length;
  return `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})`;
}

function sampleEdge(rawCount: number, maxVisual: number): number[] {
  if (rawCount <= 0) return [];
  if (rawCount <= maxVisual) {
    return Array.from({ length: rawCount }, (_, i) => i);
  }
  return Array.from({ length: maxVisual }, (_, i) =>
    Math.min(rawCount - 1, Math.round((i * (rawCount - 1)) / Math.max(1, maxVisual - 1))),
  );
}

export function LedStripStage({ layout, ledCoords, leds, poweredOn, modeLabel, totalLeds }: LedStripStageProps) {
  const [hoveredLed, setHoveredLed] = useState<LedNode | null>(null);
  const [pinnedLed, setPinnedLed] = useState<LedNode | null>(null);

  const { topNodes, rightNodes, bottomNodes, leftNodes, haloGradient } = useMemo(() => {
    const maxHoriz = 24;
    const maxVert = 12;

    const pickColor = (idx: number, disabled?: boolean): RgbColor => {
      if (disabled) return { r: 30, g: 32, b: 40 };
      if (!poweredOn || leds.length === 0) return { r: 44, g: 46, b: 56 };
      return leds[idx % leds.length];
    };

    let top: LedNode[];
    let right: LedNode[];
    let bottom: LedNode[];
    let left: LedNode[];

    if (ledCoords && ledCoords.length > 0) {
      const classified = classifyLedCoords(ledCoords);

      top = sampleEdge(classified.top.length, maxHoriz).map((off) => {
        const item = classified.top[off];
        return { index: item.index, edge: 'Top', color: pickColor(item.index, item.coord.disabled) };
      });

      right = sampleEdge(classified.right.length, maxVert).map((off) => {
        const item = classified.right[off];
        return { index: item.index, edge: 'Right', color: pickColor(item.index, item.coord.disabled) };
      });

      const bottomSampled = sampleEdge(classified.bottom.length, maxHoriz);
      const bottomRaw: LedNode[] = bottomSampled.map((off) => {
        const item = classified.bottom[off];
        return { index: item.index, edge: 'Bottom', color: pickColor(item.index, item.coord.disabled) };
      });

      bottom = [];
      if (classified.bottomGapAfterIndex !== null && bottomRaw.length >= 2) {
        let gapInserted = false;
        for (let i = 0; i < bottomRaw.length; i++) {
          bottom.push(bottomRaw[i]);
          if (
            !gapInserted &&
            i < bottomSampled.length - 1 &&
            bottomSampled[i] <= classified.bottomGapAfterIndex &&
            bottomSampled[i + 1] > classified.bottomGapAfterIndex
          ) {
            bottom.push({ index: -1, edge: 'Bottom', color: { r: 0, g: 0, b: 0 }, isGap: true });
            gapInserted = true;
          }
        }
      } else if (layout.gap > 0 && bottomRaw.length >= 4) {
        const mid = Math.floor(bottomRaw.length / 2);
        bottom.push(...bottomRaw.slice(0, mid));
        bottom.push({ index: -1, edge: 'Bottom', color: { r: 0, g: 0, b: 0 }, isGap: true });
        bottom.push(...bottomRaw.slice(mid));
      } else {
        bottom.push(...bottomRaw);
      }

      left = sampleEdge(classified.left.length, maxVert).map((off) => {
        const item = classified.left[off];
        return { index: item.index, edge: 'Left', color: pickColor(item.index, item.coord.disabled) };
      });
    } else {
      const physicalOrder: Array<{ edge: LedNode['edge']; offset: number }> = [];
      for (let i = 0; i < layout.top; i++) physicalOrder.push({ edge: 'Top', offset: i });
      for (let i = 0; i < layout.right; i++) physicalOrder.push({ edge: 'Right', offset: i });
      for (let i = 0; i < layout.bottom; i++) physicalOrder.push({ edge: 'Bottom', offset: i });
      for (let i = 0; i < layout.left; i++) physicalOrder.push({ edge: 'Left', offset: i });

      const mapped = layout.direction === 'counter-clockwise' ? [...physicalOrder].reverse() : physicalOrder;
      const indexMap = new Map<string, number>();
      for (let i = 0; i < mapped.length; i++) {
        indexMap.set(`${mapped[i].edge}:${mapped[i].offset}`, i);
      }

      top = sampleEdge(layout.top, maxHoriz).map((off) => {
        const idx = indexMap.get(`Top:${off}`) ?? 0;
        return { index: idx, edge: 'Top', color: pickColor(idx) };
      });

      right = sampleEdge(layout.right, maxVert).map((off) => {
        const idx = indexMap.get(`Right:${off}`) ?? 0;
        return { index: idx, edge: 'Right', color: pickColor(idx) };
      });

      const bottomRaw = sampleEdge(layout.bottom, maxHoriz).map((off) => {
        const idx = indexMap.get(`Bottom:${layout.bottom - 1 - off}`) ?? 0;
        return { index: idx, edge: 'Bottom' as const, color: pickColor(idx) };
      });
      bottom = [];
      if (layout.gap > 0 && bottomRaw.length >= 4) {
        const mid = Math.floor(bottomRaw.length / 2);
        bottom.push(...bottomRaw.slice(0, mid));
        bottom.push({ index: -1, edge: 'Bottom', color: { r: 0, g: 0, b: 0 }, isGap: true });
        bottom.push(...bottomRaw.slice(mid));
      } else {
        bottom.push(...bottomRaw);
      }

      left = sampleEdge(layout.left, maxVert).map((off) => {
        const idx = indexMap.get(`Left:${layout.left - 1 - off}`) ?? 0;
        return { index: idx, edge: 'Left', color: pickColor(idx) };
      });
    }

    const grad = `radial-gradient(circle at 50% 0%, ${avgColor(top.map((n) => n.color))}, transparent 65%), radial-gradient(circle at 100% 50%, ${avgColor(right.map((n) => n.color))}, transparent 60%), radial-gradient(circle at 50% 100%, ${avgColor(bottom.filter((n) => !n.isGap).map((n) => n.color))}, transparent 65%), radial-gradient(circle at 0% 50%, ${avgColor(left.map((n) => n.color))}, transparent 60%)`;

    return { topNodes: top, rightNodes: right, bottomNodes: bottom, leftNodes: left, haloGradient: grad };
  }, [layout, ledCoords, leds, poweredOn]);

  const activeLed = hoveredLed ?? pinnedLed;

  const renderNode = (node: LedNode, key: string) => {
    if (node.isGap) return <span key={key} className="led-gap-spacer" aria-hidden="true" />;
    const hex = toHex(node.color);
    const isSelected = activeLed?.index === node.index;
    const isLit = poweredOn && leds.length > 0 && node.color.r + node.color.g + node.color.b > 24;
    return (
      <button
        key={key}
        type="button"
        className={`led-node-btn ${isSelected ? 'is-selected' : ''}`}
        style={{
          backgroundColor: poweredOn ? `rgb(${node.color.r}, ${node.color.g}, ${node.color.b})` : '#2C2E38',
          boxShadow: isLit ? `0 0 8px rgba(${node.color.r}, ${node.color.g}, ${node.color.b}, 0.55)` : undefined,
        }}
        aria-label={`LED ${node.index}, ${node.edge}, ${hex}`}
        aria-pressed={pinnedLed?.index === node.index}
        onMouseEnter={() => setHoveredLed(node)}
        onMouseLeave={() => setHoveredLed(null)}
        onFocus={() => setHoveredLed(node)}
        onBlur={() => setHoveredLed(null)}
        onClick={() => setPinnedLed((prev) => (prev?.index === node.index ? null : node))}
      />
    );
  };

  return (
    <div className="led-stage-compact" aria-label="LED perimeter status">
      <div className="led-ring-wrap">
        <div
          className={`led-stage-halo ${poweredOn ? '' : 'is-off'}`}
          style={{ backgroundImage: haloGradient }}
          aria-hidden="true"
        />
        <div className="led-ring-frame">
          <div className="monitor-edge monitor-edge-top" role="group" aria-label="Top LEDs">
            {topNodes.map((n, i) => renderNode(n, `t-${i}`))}
          </div>
          <div className="monitor-edge monitor-edge-right" role="group" aria-label="Right LEDs">
            {rightNodes.map((n, i) => renderNode(n, `r-${i}`))}
          </div>
          <div className="monitor-edge monitor-edge-bottom" role="group" aria-label="Bottom LEDs">
            {bottomNodes.map((n, i) => renderNode(n, `b-${i}`))}
          </div>
          <div className="monitor-edge monitor-edge-left" role="group" aria-label="Left LEDs">
            {leftNodes.map((n, i) => renderNode(n, `l-${i}`))}
          </div>

          <div className="led-ring-center">
            {activeLed ? (
              <div className="led-ring-readout" role="status" aria-live="polite">
                <span
                  className="led-swatch-chip"
                  style={{ backgroundColor: poweredOn ? toHex(activeLed.color) : '#2C2E38' }}
                  aria-hidden="true"
                />
                <span className="mono-num">
                  #{activeLed.index} · {activeLed.edge} · {toHex(activeLed.color)}
                </span>
                {pinnedLed ? (
                  <button type="button" className="led-clear-btn" onClick={() => setPinnedLed(null)}>
                    Clear
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <span className="led-ring-mode">{modeLabel}</span>
                <span className="led-ring-meta mono-num">{totalLeds} LEDs · tap any LED</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

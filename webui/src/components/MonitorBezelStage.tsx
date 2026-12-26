import { useMemo, useState } from 'react';
import type { LedLayoutConfig, RgbColor } from '../api/types';

export interface MonitorBezelStageProps {
  layout: LedLayoutConfig;
  leds: RgbColor[];
  poweredOn: boolean;
  modeLabel: string;
  signalLabel: string;
  compact?: boolean;
  showNumbers?: boolean;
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
  if (list.length === 0) return 'rgb(30, 30, 36)';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const c of list) {
    r += c.r;
    g += c.g;
    b += c.b;
  }
  return `rgb(${Math.round(r / list.length)}, ${Math.round(g / list.length)}, ${Math.round(b / list.length)})`;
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

export function MonitorBezelStage({
  layout,
  leds,
  poweredOn,
  modeLabel,
  signalLabel,
  compact = false,
  showNumbers = false,
}: MonitorBezelStageProps) {
  const [hoveredLed, setHoveredLed] = useState<LedNode | null>(null);
  const [pinnedLed, setPinnedLed] = useState<LedNode | null>(null);

  const maxHoriz = compact ? 16 : 24;
  const maxVert = compact ? 10 : 14;

  const { topNodes, rightNodes, bottomNodes, leftNodes, haloGradient } = useMemo(() => {
    const pickColor = (physIdx: number): RgbColor => {
      if (!poweredOn || leds.length === 0) return { r: 44, g: 44, b: 52 };
      return leds[physIdx % leds.length];
    };

    const physicalOrder: Array<{ edge: LedNode['edge']; offset: number }> = [];
    for (let i = 0; i < layout.top; i++) physicalOrder.push({ edge: 'Top', offset: i });
    for (let i = 0; i < layout.right; i++) physicalOrder.push({ edge: 'Right', offset: i });
    for (let i = 0; i < layout.bottom; i++) physicalOrder.push({ edge: 'Bottom', offset: i });
    for (let i = 0; i < layout.left; i++) physicalOrder.push({ edge: 'Left', offset: i });

    const mapped =
      layout.direction === 'counter-clockwise'
        ? [...physicalOrder].reverse()
        : physicalOrder;

    const indexFor = (edge: LedNode['edge'], offset: number): number => {
      const pos = mapped.findIndex((p) => p.edge === edge && p.offset === offset);
      return pos >= 0 ? pos : 0;
    };

    const top: LedNode[] = sampleEdge(layout.top, maxHoriz).map((off) => {
      const idx = indexFor('Top', off);
      return { index: idx, edge: 'Top', color: pickColor(idx) };
    });

    const right: LedNode[] = sampleEdge(layout.right, maxVert).map((off) => {
      const idx = indexFor('Right', off);
      return { index: idx, edge: 'Right', color: pickColor(idx) };
    });

    const bottomRaw = sampleEdge(layout.bottom, maxHoriz).map((off) => {
      const idx = indexFor('Bottom', layout.bottom - 1 - off);
      return { index: idx, edge: 'Bottom' as const, color: pickColor(idx) };
    });
    const bottom: LedNode[] = [];
    if (layout.gap > 0 && bottomRaw.length >= 4) {
      const mid = Math.floor(bottomRaw.length / 2);
      bottom.push(...bottomRaw.slice(0, mid));
      bottom.push({ index: -1, edge: 'Bottom', color: { r: 0, g: 0, b: 0 }, isGap: true });
      bottom.push(...bottomRaw.slice(mid));
    } else {
      bottom.push(...bottomRaw);
    }

    const left: LedNode[] = sampleEdge(layout.left, maxVert).map((off) => {
      const idx = indexFor('Left', layout.left - 1 - off);
      return { index: idx, edge: 'Left', color: pickColor(idx) };
    });

    const topAvg = avgColor(top.map((n) => n.color));
    const rightAvg = avgColor(right.map((n) => n.color));
    const botAvg = avgColor(bottom.filter((n) => !n.isGap).map((n) => n.color));
    const leftAvg = avgColor(left.map((n) => n.color));

    const grad = `radial-gradient(circle at 50% 0%, ${topAvg}, transparent 60%), radial-gradient(circle at 100% 50%, ${rightAvg}, transparent 58%), radial-gradient(circle at 50% 100%, ${botAvg}, transparent 60%), radial-gradient(circle at 0% 50%, ${leftAvg}, transparent 58%)`;

    return { topNodes: top, rightNodes: right, bottomNodes: bottom, leftNodes: left, haloGradient: grad };
  }, [layout, leds, poweredOn, maxHoriz, maxVert]);

  const activeLed = hoveredLed ?? pinnedLed;

  const renderNode = (node: LedNode, key: string) => {
    if (node.isGap) {
      return <span key={key} className="led-gap-spacer" aria-hidden="true" />;
    }
    const hex = toHex(node.color);
    const isSelected = activeLed?.index === node.index;
    return (
      <button
        key={key}
        type="button"
        className={`led-node-btn ${isSelected ? 'is-selected' : ''}`}
        style={{ backgroundColor: poweredOn ? `rgb(${node.color.r}, ${node.color.g}, ${node.color.b})` : '#2C2C34' }}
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

  const firstTop = topNodes[0]?.index;
  const lastTop = topNodes[topNodes.length - 1]?.index;
  const lastRight = rightNodes[rightNodes.length - 1]?.index;
  const lastBottom = bottomNodes.filter((n) => !n.isGap)[0]?.index;

  return (
    <div className={`monitor-stage-bay ${compact ? 'is-compact' : ''}`} aria-label="Monitor preview">
      <div
        className={`monitor-halo ${poweredOn ? '' : 'is-off'}`}
        style={{ backgroundImage: haloGradient }}
        aria-hidden="true"
      />

      <div className="monitor-assembly">
        <div className="monitor-perimeter-frame">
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

          <div className="monitor-bezel">
            <div className="monitor-screen">
              {showNumbers ? (
                <>
                  {firstTop !== undefined ? <span className="led-corner-idx led-idx-tl">#{firstTop}</span> : null}
                  {lastTop !== undefined ? <span className="led-corner-idx led-idx-tr">#{lastTop}</span> : null}
                  {lastRight !== undefined ? <span className="led-corner-idx led-idx-br">#{lastRight}</span> : null}
                  {lastBottom !== undefined ? <span className="led-corner-idx led-idx-bl">#{lastBottom}</span> : null}
                </>
              ) : null}
              <span className="monitor-screen-mode">{modeLabel}</span>
              <span className="monitor-screen-meta">{signalLabel}</span>
            </div>
          </div>
        </div>
        {!compact ? (
          <>
            <div className="monitor-stand-neck" aria-hidden="true" />
            <div className="monitor-stand-base" aria-hidden="true" />
          </>
        ) : null}
      </div>

      <div className="led-inspector-line" role="status" aria-live="polite">
        {activeLed ? (
          <>
            <span
              className="led-swatch-chip"
              style={{ backgroundColor: poweredOn ? toHex(activeLed.color) : '#2C2C34' }}
              aria-hidden="true"
            />
            <span>
              LED #{activeLed.index} · {activeLed.edge} · {toHex(activeLed.color)}
            </span>
            {pinnedLed ? (
              <button type="button" className="led-clear-btn" onClick={() => setPinnedLed(null)}>
                Clear
              </button>
            ) : null}
          </>
        ) : (
          <span>Tap or hover an LED</span>
        )}
      </div>
    </div>
  );
}

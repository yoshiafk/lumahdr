import type { LedCoord } from '../api/types';

export type LedEdge = 'Top' | 'Right' | 'Bottom' | 'Left';

export interface ClassifiedLed {
  index: number;
  edge: LedEdge;
  coord: LedCoord;
}

export interface ClassifiedEdges {
  top: ClassifiedLed[];
  right: ClassifiedLed[];
  bottom: ClassifiedLed[];
  left: ClassifiedLed[];
  bottomGapAfterIndex: number | null;
}

const EDGE_EPS = 0.02;
const BAND_EPS = 0.01;

function matchesHorizontalBand(a: LedCoord, b: LedCoord): boolean {
  return Math.abs(a.vmin - b.vmin) < BAND_EPS && Math.abs(a.vmax - b.vmax) < BAND_EPS;
}

function matchesVerticalBand(a: LedCoord, b: LedCoord): boolean {
  return Math.abs(a.hmin - b.hmin) < BAND_EPS && Math.abs(a.hmax - b.hmax) < BAND_EPS;
}

export function classifyLedCoords(coords: LedCoord[]): ClassifiedEdges {
  const n = coords.length;
  const assigned: Array<LedEdge | null> = new Array(n).fill(null);

  const touchFlags = coords.map((c) => {
    const top = c.vmin <= EDGE_EPS;
    const bottom = c.vmax >= 1 - EDGE_EPS;
    const left = c.hmin <= EDGE_EPS;
    const right = c.hmax >= 1 - EDGE_EPS;
    return { top, bottom, left, right };
  });

  // Pass 1: unambiguous single-edge LEDs
  for (let i = 0; i < n; i++) {
    const f = touchFlags[i];
    const count = (f.top ? 1 : 0) + (f.bottom ? 1 : 0) + (f.left ? 1 : 0) + (f.right ? 1 : 0);
    if (count === 1) {
      if (f.top) assigned[i] = 'Top';
      else if (f.bottom) assigned[i] = 'Bottom';
      else if (f.left) assigned[i] = 'Left';
      else assigned[i] = 'Right';
    }
  }

  // Snapshot Pass 1 so Pass 2 neighbor checks are order-independent
  const pass1 = assigned.slice();

  // Pass 2: corner LEDs (2+ edges) and inset LEDs (0 edges)
  for (let i = 0; i < n; i++) {
    if (assigned[i] !== null) continue;
    const c = coords[i];
    const f = touchFlags[i];
    const horizEdge: LedEdge | null = f.top ? 'Top' : f.bottom ? 'Bottom' : null;
    const vertEdge: LedEdge | null = f.left ? 'Left' : f.right ? 'Right' : null;

    if (horizEdge && vertEdge) {
      const neighbors = n > 1 ? [(i - 1 + n) % n, (i + 1) % n] : [];
      let chosen: LedEdge | null = null;

      for (const ni of neighbors) {
        const nEdge = pass1[ni];
        if ((nEdge === 'Top' || nEdge === 'Bottom') && nEdge === horizEdge && matchesHorizontalBand(c, coords[ni])) {
          chosen = horizEdge;
          break;
        }
      }
      if (!chosen) {
        for (const ni of neighbors) {
          const nEdge = pass1[ni];
          if ((nEdge === 'Left' || nEdge === 'Right') && nEdge === vertEdge && matchesVerticalBand(c, coords[ni])) {
            chosen = vertEdge;
            break;
          }
        }
      }
      if (!chosen) {
        const hSpan = c.hmax - c.hmin;
        const vSpan = c.vmax - c.vmin;
        chosen = hSpan <= vSpan ? horizEdge : vertEdge;
      }
      assigned[i] = chosen;
    } else if (horizEdge) {
      assigned[i] = horizEdge;
    } else if (vertEdge) {
      assigned[i] = vertEdge;
    } else {
      const dTop = c.vmin;
      const dBottom = 1 - c.vmax;
      const dLeft = c.hmin;
      const dRight = 1 - c.hmax;
      const minD = Math.min(dTop, dBottom, dLeft, dRight);
      if (minD === dTop) assigned[i] = 'Top';
      else if (minD === dBottom) assigned[i] = 'Bottom';
      else if (minD === dLeft) assigned[i] = 'Left';
      else assigned[i] = 'Right';
    }
  }

  const top: ClassifiedLed[] = [];
  const right: ClassifiedLed[] = [];
  const bottom: ClassifiedLed[] = [];
  const left: ClassifiedLed[] = [];

  for (let i = 0; i < n; i++) {
    const edge = assigned[i] ?? 'Top';
    const item: ClassifiedLed = { index: i, edge, coord: coords[i] };
    if (edge === 'Top') top.push(item);
    else if (edge === 'Right') right.push(item);
    else if (edge === 'Bottom') bottom.push(item);
    else left.push(item);
  }

  const midH = (item: ClassifiedLed) => (item.coord.hmin + item.coord.hmax) / 2;
  const midV = (item: ClassifiedLed) => (item.coord.vmin + item.coord.vmax) / 2;

  top.sort((a, b) => midH(a) - midH(b));
  bottom.sort((a, b) => midH(a) - midH(b));
  right.sort((a, b) => midV(a) - midV(b));
  left.sort((a, b) => midV(a) - midV(b));

  let bottomGapAfterIndex: number | null = null;
  if (bottom.length >= 2) {
    const avgWidth =
      bottom.reduce((sum, item) => sum + Math.max(0, item.coord.hmax - item.coord.hmin), 0) / bottom.length;
    const threshold = avgWidth * 0.75;
    let largestGap = threshold;
    for (let k = 0; k < bottom.length - 1; k++) {
      const gap = bottom[k + 1].coord.hmin - bottom[k].coord.hmax;
      if (gap > largestGap) {
        largestGap = gap;
        bottomGapAfterIndex = k;
      }
    }
  }

  return { top, right, bottom, left, bottomGapAfterIndex };
}

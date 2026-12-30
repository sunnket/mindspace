import type { CanvasObjectData } from '@/lib/db';

export type AlignAxis = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type DistributeDirection = 'horizontal' | 'vertical';

export interface PositionMove {
  id: string;
  x: number;
  y: number;
}

export interface WorldRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function computeSelectionBounds(items: CanvasObjectData[], padding = 0): WorldRect | null {
  if (items.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const item of items) {
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + item.width);
    maxY = Math.max(maxY, item.y + item.height);
  }

  return {
    x: minX - padding,
    y: minY - padding,
    width: Math.max(80, maxX - minX + padding * 2),
    height: Math.max(80, maxY - minY + padding * 2),
  };
}

export function computeAlignmentMoves(items: CanvasObjectData[], axis: AlignAxis): PositionMove[] {
  if (items.length < 2) return [];
  const bounds = computeSelectionBounds(items);
  if (!bounds) return [];

  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const rightEdge = bounds.x + bounds.width;
  const bottomEdge = bounds.y + bounds.height;

  return items.map((item) => {
    switch (axis) {
      case 'left':
        return { id: item.id, x: bounds.x, y: item.y };
      case 'center':
        return { id: item.id, x: Math.round(centerX - item.width / 2), y: item.y };
      case 'right':
        return { id: item.id, x: Math.round(rightEdge - item.width), y: item.y };
      case 'top':
        return { id: item.id, x: item.x, y: bounds.y };
      case 'middle':
        return { id: item.id, x: item.x, y: Math.round(centerY - item.height / 2) };
      case 'bottom':
        return { id: item.id, x: item.x, y: Math.round(bottomEdge - item.height) };
    }
  });
}

export function computeDistributeMoves(
  items: CanvasObjectData[],
  direction: DistributeDirection
): PositionMove[] {
  if (items.length < 3) return [];

  if (direction === 'horizontal') {
    const sorted = [...items].sort((a, b) => a.x - b.x);
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan = last.x + last.width - first.x;
    const totalWidth = sorted.reduce((acc, item) => acc + item.width, 0);
    const gap = (totalSpan - totalWidth) / (sorted.length - 1);

    let cursor = first.x;
    return sorted.map((item, idx) => {
      const nextX = idx === 0 ? first.x : idx === sorted.length - 1 ? last.x : Math.round(cursor);
      cursor = nextX + item.width + gap;
      return { id: item.id, x: nextX, y: item.y };
    });
  }

  const sorted = [...items].sort((a, b) => a.y - b.y);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const totalSpan = last.y + last.height - first.y;
  const totalHeight = sorted.reduce((acc, item) => acc + item.height, 0);
  const gap = (totalSpan - totalHeight) / (sorted.length - 1);

  let cursor = first.y;
  return sorted.map((item, idx) => {
    const nextY = idx === 0 ? first.y : idx === sorted.length - 1 ? last.y : Math.round(cursor);
    cursor = nextY + item.height + gap;
    return { id: item.id, x: item.x, y: nextY };
  });
}

export function computeTidyGridMoves(items: CanvasObjectData[], gap = 28): PositionMove[] {
  if (items.length < 2) return [];
  const bounds = computeSelectionBounds(items);
  if (!bounds) return [];

  const sorted = [...items].sort((a, b) =>
    Math.abs(a.y - b.y) > 48 ? a.y - b.y : a.x - b.x
  );
  const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(sorted.length))));

  const moves: PositionMove[] = [];
  let rowY = bounds.y;

  for (let start = 0; start < sorted.length; start += cols) {
    const row = sorted.slice(start, start + cols);
    let colX = bounds.x;
    let maxHeight = 0;

    for (const item of row) {
      moves.push({ id: item.id, x: Math.round(colX), y: Math.round(rowY) });
      colX += item.width + gap;
      maxHeight = Math.max(maxHeight, item.height);
    }
    rowY += maxHeight + gap;
  }

  return moves;
}

export function intersectMarquee(objects: CanvasObjectData[], rect: WorldRect): string[] {
  const rx2 = rect.x + rect.width;
  const ry2 = rect.y + rect.height;

  return objects
    .filter((obj) => {
      if (obj.type === 'frame' || obj.type === 'arrow') return false;
      const ox2 = obj.x + obj.width;
      const oy2 = obj.y + obj.height;
      return obj.x < rx2 && ox2 > rect.x && obj.y < ry2 && oy2 > rect.y;
    })
    .map((obj) => obj.id);
}

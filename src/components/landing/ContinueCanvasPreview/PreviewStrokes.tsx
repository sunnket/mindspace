'use client';

import React, { useMemo } from 'react';
import { getStroke } from 'perfect-freehand';
import type { PreviewStrokesProps } from './types';
import styles from './ContinueCanvasPreview.module.css';

function strokeToPath(points: number[][]): string {
  if (!points.length) return '';
  const d = points.reduce<(string | number)[]>(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...points[0], 'Q']
  );
  d.push('Z');
  return d.join(' ');
}

export default React.memo(function PreviewStrokes({ strokes }: PreviewStrokesProps) {
  const rendered = useMemo(
    () =>
      strokes.map((s) => {
        const outline = getStroke(s.points, {
          size: s.size,
          thinning: s.pressure === false ? 0 : 0.5,
          smoothing: s.smoothing ?? 0.5,
          streamline: s.stabilization ?? 0.5,
          start: { taper: 0, cap: true },
          end: { taper: 25, cap: true },
        });
        return {
          id: s.id,
          d: strokeToPath(outline),
          color: s.color,
          opacity: (s.opacity ?? (s.isHighlighter ? 0.35 : 0.9)) * (s.flow ?? 1),
        };
      }),
    [strokes]
  );

  if (rendered.length === 0) return null;

  return (
    <svg className={styles.connectionsSvg} width="1" height="1" aria-hidden="true">
      {rendered.map((item) => (
        <path key={item.id} d={item.d} fill={item.color} opacity={item.opacity} />
      ))}
    </svg>
  );
});

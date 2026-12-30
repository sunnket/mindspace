'use client';

import { useCallback, useRef } from 'react';

const EDGE_EPSILON_PX = 2;

function syncEdgeState(node: HTMLElement): void {
  const maxScrollLeft = node.scrollWidth - node.clientWidth;
  const atStart = node.scrollLeft <= EDGE_EPSILON_PX;
  const atEnd = maxScrollLeft <= EDGE_EPSILON_PX || node.scrollLeft >= maxScrollLeft - EDGE_EPSILON_PX;
  node.dataset.atStart = atStart ? 'true' : 'false';
  node.dataset.atEnd = atEnd ? 'true' : 'false';
}

/**
 * Turns vertical mouse-wheel gestures into horizontal scrolling on overflowing
 * strips and maintains `data-at-start` / `data-at-end` attributes for subtle
 * edge-fade masks.
 */
export function useHorizontalScroll<T extends HTMLElement>() {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((node: T | null) => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    if (!node) return;

    const handleWheel = (e: WheelEvent) => {
      const canScrollX = node.scrollWidth > node.clientWidth + EDGE_EPSILON_PX;
      if (!canScrollX || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      node.scrollLeft += e.deltaY;
    };

    const handleScroll = () => syncEdgeState(node);
    const observer = new ResizeObserver(() => syncEdgeState(node));

    syncEdgeState(node);
    node.addEventListener('wheel', handleWheel, { passive: false });
    node.addEventListener('scroll', handleScroll, { passive: true });
    observer.observe(node);

    cleanupRef.current = () => {
      node.removeEventListener('wheel', handleWheel);
      node.removeEventListener('scroll', handleScroll);
      observer.disconnect();
    };
  }, []);
}

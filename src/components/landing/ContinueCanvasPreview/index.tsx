'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_BACKGROUND, isDarkColor, paperColor } from '@/lib/canvasTheme';
import type { HeroPinSpot } from '@/lib/db';
import {
  PREVIEW_MAX_ZOOM,
  PREVIEW_MIN_ZOOM,
  computeInitialPreviewView,
  getStoredHeroPin,
  isSamePinSpot,
  saveStoredHeroPin,
} from '@/lib/heroPin';
import { toast } from '@/store/toastStore';
import PreviewBlock from './PreviewBlock';
import PreviewControls from './PreviewControls';
import PreviewStrokes from './PreviewStrokes';
import type { ContinueCanvasPreviewProps } from './types';
import styles from './ContinueCanvasPreview.module.css';

const ZOOM_BUTTON_STEP = 1.24;
const WHEEL_ZOOM_SENSITIVITY = 0.0018;

function clampZoom(z: number): number {
  return Math.min(PREVIEW_MAX_ZOOM, Math.max(PREVIEW_MIN_ZOOM, z));
}

export default function ContinueCanvasPreview({
  canvasId,
  objects,
  connections,
  strokes,
  camera,
  background,
  heroPin,
  onOpenCanvas,
  onPinChange,
}: ContinueCanvasPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 420, height: 224 });
  const [pinnedSpot, setPinnedSpot] = useState<HeroPinSpot | null>(() =>
    getStoredHeroPin(canvasId, heroPin)
  );
  const [view, setView] = useState<HeroPinSpot>(() =>
    computeInitialPreviewView(camera, objects, getStoredHeroPin(canvasId, heroPin), 420, 224)
  );
  const [isPanning, setIsPanning] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originWorldX: number;
    originWorldY: number;
  } | null>(null);
  const viewRef = useRef<HeroPinSpot>(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  // Measure container accurately for centering math
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  // Non-passive wheel listener so zooming inside the preview never scrolls the page
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = node.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;

      setView((curr) => {
        const factor = Math.exp(-e.deltaY * WHEEL_ZOOM_SENSITIVITY);
        const nextZoom = clampZoom(curr.zoom * factor);
        if (nextZoom === curr.zoom) return curr;

        // Keep the world point directly under the cursor fixed during zoom
        const offsetFromCenterX = localX - rect.width / 2;
        const offsetFromCenterY = localY - rect.height / 2;
        const cursorWorldX = curr.x + offsetFromCenterX / curr.zoom;
        const cursorWorldY = curr.y + offsetFromCenterY / curr.zoom;

        return {
          x: cursorWorldX - offsetFromCenterX / nextZoom,
          y: cursorWorldY - offsetFromCenterY / nextZoom,
          zoom: nextZoom,
        };
      });
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originWorldX: viewRef.current.x,
      originWorldY: viewRef.current.y,
    };
    setIsPanning(true);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setView((curr) => ({
      ...curr,
      x: drag.originWorldX - dx / curr.zoom,
      y: drag.originWorldY - dy / curr.zoom,
    }));
  }, []);

  const endPan = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsPanning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const handleZoomBy = useCallback((factor: number) => {
    setView((curr) => ({ ...curr, zoom: clampZoom(curr.zoom * factor) }));
  }, []);

  const handlePinCurrent = useCallback(async () => {
    const spot: HeroPinSpot = {
      x: viewRef.current.x,
      y: viewRef.current.y,
      zoom: viewRef.current.zoom,
    };
    setPinnedSpot(spot);
    onPinChange?.(spot);
    await saveStoredHeroPin(canvasId, spot);
    toast.success('Pinned this spot on your Continue preview');
  }, [canvasId, onPinChange]);

  const handleUnpin = useCallback(async () => {
    setPinnedSpot(null);
    onPinChange?.(null);
    await saveStoredHeroPin(canvasId, null);
    setView(computeInitialPreviewView(camera, objects, null, size.width, size.height));
    toast.info('Unpinned — showing where you left off');
  }, [camera, canvasId, objects, onPinChange, size.height, size.width]);

  const handleGoToPin = useCallback(() => {
    if (!pinnedSpot) return;
    setView(pinnedSpot);
  }, [pinnedSpot]);

  const resolvedBg = background ?? DEFAULT_BACKGROUND;
  const boardPaperHex = useMemo(() => paperColor(resolvedBg), [resolvedBg]);
  const isDarkBoard = resolvedBg.dark ?? isDarkColor(boardPaperHex);

  const sortedObjects = useMemo(
    () => [...objects].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)),
    [objects]
  );

  const objectById = useMemo(() => {
    const map = new Map<string, (typeof objects)[number]>();
    for (const o of objects) map.set(o.id, o);
    return map;
  }, [objects]);

  const translateX = size.width / 2 - view.x * view.zoom;
  const translateY = size.height / 2 - view.y * view.zoom;
  const gridGap = Math.max(12, Math.round(28 * view.zoom));
  const dotColor = isDarkBoard ? 'rgba(255,255,255,0.12)' : 'rgba(45,42,38,0.12)';
  const isAtPin = isSamePinSpot(pinnedSpot, view);

  return (
    <div
      ref={containerRef}
      className={`${styles.viewport} ${isPanning ? styles.viewportPanning : ''}`}
      style={{ backgroundColor: boardPaperHex }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      role="region"
      aria-label="Live canvas preview — drag to pan, scroll to zoom"
    >
      {/* Subtle canvas dot grid */}
      <div
        className={styles.dotGrid}
        style={{
          backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
          backgroundSize: `${gridGap}px ${gridGap}px`,
          backgroundPosition: `${translateX % gridGap}px ${translateY % gridGap}px`,
        }}
      />

      {/* Live world contents */}
      <div
        className={styles.world}
        style={{
          transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${view.zoom})`,
        }}
      >
        {connections.length > 0 && (
          <svg className={styles.connectionsSvg} width="1" height="1" aria-hidden="true">
            {connections.map((conn) => {
              const from = objectById.get(conn.fromId);
              const to = objectById.get(conn.toId);
              if (!from || !to) return null;
              const fx = from.x + from.width / 2;
              const fy = from.y + from.height / 2;
              const tx = to.x + to.width / 2;
              const ty = to.y + to.height / 2;
              const stroke = (conn.style?.color as string) || 'var(--accent)';
              return (
                <path
                  key={conn.id}
                  d={`M ${fx} ${fy} Q ${(fx + tx) / 2} ${(fy + ty) / 2 - 24} ${tx} ${ty}`}
                  stroke={stroke}
                  strokeWidth="2"
                  fill="none"
                  opacity="0.55"
                />
              );
            })}
          </svg>
        )}

        <PreviewStrokes strokes={strokes} />

        {sortedObjects.map((obj) => (
          <PreviewBlock
            key={obj.id}
            obj={obj}
            isDarkBoard={isDarkBoard}
            boardPaperHex={boardPaperHex}
          />
        ))}
      </div>

      {objects.length === 0 && strokes.length === 0 && (
        <div className={styles.emptyState}>
          <span className={styles.emptyLabel}>Empty canvas</span>
        </div>
      )}

      {/* Center reticle appears while panning so pinning a spot feels exact */}
      <div
        className={`${styles.reticle} ${isPanning ? styles.reticleVisible : ''}`}
        aria-hidden="true"
      />

      <PreviewControls
        zoom={view.zoom}
        pinnedSpot={pinnedSpot}
        isAtPin={isAtPin}
        onZoomIn={() => handleZoomBy(ZOOM_BUTTON_STEP)}
        onZoomOut={() => handleZoomBy(1 / ZOOM_BUTTON_STEP)}
        onPinCurrent={() => void handlePinCurrent()}
        onUnpin={() => void handleUnpin()}
        onGoToPin={handleGoToPin}
        onOpenCanvas={onOpenCanvas}
      />
    </div>
  );
}

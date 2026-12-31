'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_BACKGROUND,
  deriveThemeVars,
  isDarkColor,
  paperColor,
} from '@/lib/canvasTheme';
import type { HeroPinSpot, HeroWallpaper } from '@/lib/db';
import {
  PREVIEW_MAX_ZOOM,
  PREVIEW_MIN_ZOOM,
  computeInitialPreviewView,
  getStoredHeroPin,
  isSamePinSpot,
  normalizePinSpot,
  saveStoredHeroPin,
} from '@/lib/heroPin';
import {
  getStoredHeroWallpaper,
  saveStoredHeroWallpaper,
} from '@/lib/heroWallpaper';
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
  heroWallpaper,
  extraGalleryUrls,
  onPinChange,
  onWallpaperChange,
}: ContinueCanvasPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const [size, setSize] = useState({ width: 460, height: 224 });
  const sizeRef = useRef(size);

  const [pinnedSpot, setPinnedSpot] = useState<HeroPinSpot | null>(() =>
    getStoredHeroPin(canvasId, heroPin)
  );
  const [wallpaper, setWallpaper] = useState<HeroWallpaper | null>(() =>
    getStoredHeroWallpaper(canvasId, heroWallpaper)
  );
  const [galleryOpen, setGalleryOpen] = useState(false);

  const [view, setView] = useState<HeroPinSpot>(() =>
    computeInitialPreviewView(camera, objects, getStoredHeroPin(canvasId, heroPin), 460, 224)
  );
  const viewRef = useRef<HeroPinSpot>(view);
  const [isPanning, setIsPanning] = useState(false);

  const coverOnly = wallpaper?.mode === 'cover';
  const coverOnlyRef = useRef(coverOnly);
  useEffect(() => {
    coverOnlyRef.current = coverOnly;
  }, [coverOnly]);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originWorldX: number;
    originWorldY: number;
  } | null>(null);

  const paintTransform = useCallback((spot: HeroPinSpot, w: number, h: number) => {
    const tx = w / 2 - spot.x * spot.zoom;
    const ty = h / 2 - spot.y * spot.zoom;
    if (worldRef.current) {
      worldRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${spot.zoom})`;
    }
    if (gridRef.current) {
      const gap = Math.max(12, Math.round(28 * spot.zoom));
      gridRef.current.style.backgroundSize = `${gap}px ${gap}px`;
      gridRef.current.style.backgroundPosition = `${tx % gap}px ${ty % gap}px`;
    }
  }, []);

  const commitSpot = useCallback(
    (next: HeroPinSpot) => {
      viewRef.current = next;
      paintTransform(next, sizeRef.current.width, sizeRef.current.height);
      setView(next);
    },
    [paintTransform]
  );

  // Measure container accurately for centering math
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const sync = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextSize = { width: rect.width, height: rect.height };
        sizeRef.current = nextSize;
        setSize(nextSize);
        paintTransform(viewRef.current, nextSize.width, nextSize.height);
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(node);
    return () => ro.disconnect();
  }, [paintTransform]);

  // Non-passive wheel listener so zooming inside the preview never scrolls the page
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const handleWheel = (e: WheelEvent) => {
      if (coverOnlyRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = node.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;

      const curr = viewRef.current;
      const factor = Math.exp(-e.deltaY * WHEEL_ZOOM_SENSITIVITY);
      const nextZoom = clampZoom(curr.zoom * factor);
      if (nextZoom === curr.zoom) return;

      const offsetFromCenterX = localX - rect.width / 2;
      const offsetFromCenterY = localY - rect.height / 2;
      const cursorWorldX = curr.x + offsetFromCenterX / curr.zoom;
      const cursorWorldY = curr.y + offsetFromCenterY / curr.zoom;

      commitSpot({
        x: cursorWorldX - offsetFromCenterX / nextZoom,
        y: cursorWorldY - offsetFromCenterY / nextZoom,
        zoom: nextZoom,
      });
    };

    node.addEventListener('wheel', handleWheel, { passive: false });
    return () => node.removeEventListener('wheel', handleWheel);
  }, [commitSpot]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || coverOnlyRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originWorldX: viewRef.current.x,
      originWorldY: viewRef.current.y,
    };
    setIsPanning(true);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const curr = viewRef.current;
      const next: HeroPinSpot = {
        x: drag.originWorldX - (e.clientX - drag.startX) / curr.zoom,
        y: drag.originWorldY - (e.clientY - drag.startY) / curr.zoom,
        zoom: curr.zoom,
      };
      viewRef.current = next;
      paintTransform(next, sizeRef.current.width, sizeRef.current.height);
    },
    [paintTransform]
  );

  const endPan = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsPanning(false);
    setView({ ...viewRef.current });
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const handleZoomBy = useCallback(
    (factor: number) => {
      const curr = viewRef.current;
      commitSpot({ ...curr, zoom: clampZoom(curr.zoom * factor) });
    },
    [commitSpot]
  );

  const handlePinCurrent = useCallback(async () => {
    const spot = normalizePinSpot(viewRef.current);
    setPinnedSpot(spot);
    commitSpot(spot);
    onPinChange?.(spot);
    await saveStoredHeroPin(canvasId, spot);
    toast.success('Pinned this spot');
  }, [canvasId, commitSpot, onPinChange]);

  const handleUnpin = useCallback(async () => {
    setPinnedSpot(null);
    onPinChange?.(null);
    await saveStoredHeroPin(canvasId, null);
    toast.info('Pin removed');
  }, [canvasId, onPinChange]);

  const handleGoToPin = useCallback(() => {
    if (!pinnedSpot) return;
    commitSpot(pinnedSpot);
  }, [commitSpot, pinnedSpot]);

  const handleWallpaperSelect = useCallback(
    async (next: HeroWallpaper | null) => {
      setWallpaper(next);
      onWallpaperChange?.(next);
      await saveStoredHeroWallpaper(canvasId, next);
    },
    [canvasId, onWallpaperChange]
  );

  const resolvedBg = background ?? DEFAULT_BACKGROUND;
  const boardPaperHex = useMemo(() => paperColor(resolvedBg), [resolvedBg]);
  const isDarkBoard = resolvedBg.dark ?? isDarkColor(boardPaperHex);
  const themeVars = useMemo(() => deriveThemeVars(resolvedBg), [resolvedBg]);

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
  const dotColor = isDarkBoard ? 'rgba(255,255,255,0.12)' : 'rgba(45,42,38,0.14)';
  const isAtPin = isSamePinSpot(pinnedSpot, view);

  const viewportStyle = useMemo(
    () =>
      ({
        ...themeVars,
        backgroundColor: boardPaperHex,
      }) as React.CSSProperties,
    [boardPaperHex, themeVars]
  );

  return (
    <div
      ref={containerRef}
      data-canvas-theme={isDarkBoard ? 'dark' : 'light'}
      className={`${styles.viewport} ${isPanning ? styles.viewportPanning : ''} ${coverOnly ? styles.viewportCoverOnly : ''}`}
      style={viewportStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      role="region"
      aria-label="Live canvas preview — drag to pan, scroll to zoom"
    >
      {/* Custom uploaded wallpaper for this preview area */}
      {wallpaper && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wallpaper.url} alt="" className={styles.wallpaperImg} />
          {!coverOnly && (
            <div
              className={styles.wallpaperScrim}
              style={{ opacity: wallpaper.dim ?? 0.24 }}
              aria-hidden="true"
            />
          )}
        </>
      )}

      {/* Subtle canvas dot grid (hidden when a custom wallpaper is active) */}
      {!wallpaper && (
        <div
          ref={gridRef}
          className={styles.dotGrid}
          style={{
            backgroundImage: `radial-gradient(${dotColor} 1px, transparent 1px)`,
            backgroundSize: `${gridGap}px ${gridGap}px`,
            backgroundPosition: `${translateX % gridGap}px ${translateY % gridGap}px`,
          }}
        />
      )}

      {/* Live world contents */}
      {!coverOnly && (
        <div
          ref={worldRef}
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
                    opacity="0.6"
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
      )}

      {!coverOnly && !wallpaper && objects.length === 0 && strokes.length === 0 && (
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
        wallpaper={wallpaper}
        extraGalleryUrls={extraGalleryUrls}
        galleryOpen={galleryOpen}
        onGalleryOpenChange={setGalleryOpen}
        onWallpaperSelect={(next) => void handleWallpaperSelect(next)}
        onZoomIn={() => handleZoomBy(ZOOM_BUTTON_STEP)}
        onZoomOut={() => handleZoomBy(1 / ZOOM_BUTTON_STEP)}
        onPinCurrent={() => void handlePinCurrent()}
        onUnpin={() => void handleUnpin()}
        onGoToPin={handleGoToPin}
      />
    </div>
  );
}

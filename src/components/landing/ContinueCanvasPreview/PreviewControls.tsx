'use client';

import React from 'react';
import WallpaperGalleryPopover from './WallpaperGalleryPopover';
import type { PreviewControlsProps } from './types';
import styles from './ContinueCanvasPreview.module.css';

function stopEvt(e: React.SyntheticEvent): void {
  e.stopPropagation();
}

export default function PreviewControls({
  zoom,
  pinnedSpot,
  isAtPin,
  wallpaper,
  extraGalleryUrls,
  galleryOpen,
  onGalleryOpenChange,
  onWallpaperSelect,
  onZoomIn,
  onZoomOut,
  onPinCurrent,
  onUnpin,
  onGoToPin,
}: PreviewControlsProps) {
  const zoomPct = Math.round(zoom * 100);
  const pinLabel = !pinnedSpot ? 'Pin spot' : isAtPin ? 'Pinned' : 'Pin here';
  const coverOnly = wallpaper?.mode === 'cover';

  return (
    <div className={`${styles.hudLayer} ${galleryOpen ? styles.hudLayerPinnedOpen : ''}`}>
      {!coverOnly && (
        <div className={styles.topLeftHud}>
          {pinnedSpot ? (
            <button
              type="button"
              onPointerDown={stopEvt}
              onClick={(e) => {
                e.stopPropagation();
                onGoToPin();
              }}
              title={isAtPin ? 'Showing your pinned spot' : 'Jump back to your pinned spot'}
              className={`${styles.statusPill} ${styles.statusPillClickable}`}
            >
              <span className={`${styles.statusDot} ${styles.statusDotPinned}`} aria-hidden="true" />
              <span>{isAtPin ? 'Pinned spot' : 'Jump to pin'}</span>
            </button>
          ) : (
            <span className={styles.statusPill}>
              <span className={styles.statusDot} aria-hidden="true" />
              <span>Where you left off</span>
            </span>
          )}
        </div>
      )}

      <div className={styles.bottomHud}>
        {/* Zoom controls (hidden when showing pure wallpaper cover) */}
        {!coverOnly ? (
          <div className={styles.controlGroup} onPointerDown={stopEvt}>
            <button
              type="button"
              onClick={onZoomOut}
              title="Zoom out"
              aria-label="Zoom out preview"
              className={styles.iconBtn}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
            <span className={styles.zoomReadout}>{zoomPct}%</span>
            <button
              type="button"
              onClick={onZoomIn}
              title="Zoom in"
              aria-label="Zoom in preview"
              className={styles.iconBtn}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
        ) : (
          <div />
        )}

        {/* Pin & Custom Wallpaper Gallery controls */}
        <div className={styles.controlGroup} onPointerDown={stopEvt}>
          {!coverOnly && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isAtPin) {
                    onUnpin();
                  } else {
                    onPinCurrent();
                  }
                }}
                title={
                  !pinnedSpot
                    ? 'Pin this exact spot as your Continue view'
                    : isAtPin
                      ? 'Click to unpin this spot'
                      : 'Pin this new spot'
                }
                className={`${styles.pillBtn} ${isAtPin ? styles.pillBtnActive : ''}`}
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill={isAtPin ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 17v5" />
                  <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
                </svg>
                <span>{pinLabel}</span>
              </button>

              {pinnedSpot && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnpin();
                  }}
                  title="Remove pin"
                  aria-label="Remove pinned spot"
                  className={styles.iconBtn}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}

              <span className={styles.hudDivider} aria-hidden="true" />
            </>
          )}

          <WallpaperGalleryPopover
            value={wallpaper}
            extraGalleryUrls={extraGalleryUrls}
            open={galleryOpen}
            onOpenChange={onGalleryOpenChange}
            onChange={onWallpaperSelect}
          />
        </div>
      </div>
    </div>
  );
}

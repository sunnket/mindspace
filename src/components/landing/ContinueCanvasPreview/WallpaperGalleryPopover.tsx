'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { HeroWallpaper } from '@/lib/db';
import {
  addImageToWallpaperGallery,
  compressWallpaperFile,
  getWallpaperGallery,
  removeImageFromWallpaperGallery,
} from '@/lib/heroWallpaper';
import { toast } from '@/store/toastStore';
import styles from './ContinueCanvasPreview.module.css';

interface WallpaperGalleryPopoverProps {
  value: HeroWallpaper | null;
  extraGalleryUrls?: string[];
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onChange: (next: HeroWallpaper | null) => void;
}

export default function WallpaperGalleryPopover({
  value,
  extraGalleryUrls = [],
  open,
  onOpenChange,
  onChange,
}: WallpaperGalleryPopoverProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const currentUrl = value?.url;
  const hasWallpaper = Boolean(value);
  const [localGallery, setLocalGallery] = useState<string[]>(() =>
    getWallpaperGallery(currentUrl)
  );

  const mergedGallery = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const u of [...localGallery, ...(currentUrl ? [currentUrl] : []), ...extraGalleryUrls]) {
      if (u && !seen.has(u)) {
        seen.add(u);
        list.push(u);
      }
    }
    return list.slice(0, 9);
  }, [currentUrl, extraGalleryUrls, localGallery]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      onOpenChange(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    const onScroll = (e: Event) => {
      if (popRef.current?.contains(e.target as Node)) return;
      onOpenChange(false);
    };

    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [onOpenChange, open]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !popRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const popW = Math.min(272, window.innerWidth - 20);
    const popH = popRef.current.offsetHeight || 240;
    const left = Math.max(10, Math.min(rect.right - popW, window.innerWidth - popW - 10));
    const above = rect.top - popH - 10;
    const top = above >= 10 ? above : Math.min(rect.bottom + 10, window.innerHeight - popH - 10);
    popRef.current.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, [hasWallpaper, mergedGallery.length, open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please pick an image file');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await compressWallpaperFile(file);
      const updated = addImageToWallpaperGallery(dataUrl);
      setLocalGallery(updated);
      onChange({
        url: dataUrl,
        mode: value?.mode ?? 'backdrop',
        dim: value?.dim ?? 0.24,
      });
      toast.success('Wallpaper applied');
    } catch {
      toast.error('Could not load that image');
    } finally {
      setUploading(false);
    }
  };

  const handlePickUrl = (url: string) => {
    onChange({
      url,
      mode: value?.mode ?? 'backdrop',
      dim: value?.dim ?? 0.24,
    });
  };

  const handleDeleteFromGallery = (e: React.MouseEvent, url: string) => {
    e.stopPropagation();
    setLocalGallery(removeImageFromWallpaperGallery(url));
    if (value?.url === url) {
      onChange(null);
    }
  };

  const currentMode = value?.mode ?? 'backdrop';

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className={styles.hiddenFileInput}
        onChange={(e) => void handleFileChange(e)}
      />

      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenChange(!open);
        }}
        title="Preview wallpaper gallery"
        aria-label="Preview wallpaper gallery"
        aria-expanded={open}
        className={`${styles.pillBtn} ${value || open ? styles.pillBtnActive : ''}`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
        <span>Gallery</span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                ref={popRef}
                className={styles.galleryPortal}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
              >
                <motion.div
                  role="dialog"
                  aria-label="Preview wallpaper gallery"
                  className={styles.galleryPopover}
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className={styles.galleryHeader}>
                    <span className={styles.galleryTitle}>Wallpaper Gallery</span>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className={styles.uploadPillBtn}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      <span>{uploading ? 'Loading…' : 'Upload'}</span>
                    </button>
                  </div>

                  {mergedGallery.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={styles.emptyGalleryDrop}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <path d="M21 15l-5-5L5 21" />
                      </svg>
                      <span>Choose an image for this area</span>
                    </button>
                  ) : (
                    <div className={styles.galleryGrid}>
                      {mergedGallery.map((url, idx) => {
                        const active = value?.url === url;
                        return (
                          <div
                            key={`${idx}-${url.slice(0, 32)}`}
                            role="button"
                            tabIndex={0}
                            onClick={() => handlePickUrl(url)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handlePickUrl(url);
                              }
                            }}
                            className={`${styles.galleryThumb} ${active ? styles.galleryThumbActive : ''}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className={styles.galleryThumbImg} />
                            <button
                              type="button"
                              onClick={(e) => handleDeleteFromGallery(e, url)}
                              title="Remove image"
                              aria-label="Remove image from gallery"
                              className={styles.galleryThumbRemove}
                            >
                              ×
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {value && (
                    <div className={styles.galleryFooter}>
                      <div className={styles.modeSwitch}>
                        <button
                          type="button"
                          onClick={() => onChange({ ...value, mode: 'backdrop' })}
                          className={`${styles.modeOpt} ${currentMode === 'backdrop' ? styles.modeOptActive : ''}`}
                        >
                          With cards
                        </button>
                        <button
                          type="button"
                          onClick={() => onChange({ ...value, mode: 'cover' })}
                          className={`${styles.modeOpt} ${currentMode === 'cover' ? styles.modeOptActive : ''}`}
                        >
                          Wallpaper only
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChange(null)}
                        className={styles.clearWallpaperBtn}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

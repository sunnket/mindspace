'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getHomeThemePreset,
  getSavedHomeThemeId,
  subscribeHomeTheme,
} from '@/lib/homeTheme';
import HomeThemeGrid from './HomeThemeGrid';
import styles from './HomeThemePicker.module.css';

export default function HomeThemePicker() {
  const uid = useId().replace(/:/g, '');
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>(() => getSavedHomeThemeId());
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return subscribeHomeTheme((nextId) => setActiveId(nextId));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activePreset = getHomeThemePreset(activeId);
  const gradId = `guest-theme-dot-${uid}`;

  return (
    <div ref={wrapRef} className={styles.wrapper}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Home theme: ${activePreset.name}`}
        title={`Home theme: ${activePreset.name}`}
        className={`${styles.guestTrigger} ${open ? styles.guestTriggerOpen : ''}`}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={activePreset.swatch[0]} />
              <stop offset="100%" stopColor={activePreset.swatch[1]} />
            </linearGradient>
          </defs>
          <circle cx="8" cy="8" r="7" fill={`url(#${gradId})`} stroke={activePreset.accent || '#D89A6E'} strokeWidth="1.6" />
        </svg>
        <span>{activePreset.name}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose Home theme"
            className={styles.popover}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <HomeThemeGrid />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

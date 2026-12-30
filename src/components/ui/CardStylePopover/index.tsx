'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CARD_PATTERNS,
  CARD_TINTS,
  type CardPatternId,
  type CardTintId,
  type ResolvedCardStyle,
} from '@/lib/cardPatterns';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import { useHorizontalScroll } from '@/hooks/useHorizontalScroll';
import styles from './CardStylePopover.module.css';

interface CardStylePopoverProps {
  value: ResolvedCardStyle;
  onChange: (next: ResolvedCardStyle) => void;
  variant?: 'pill' | 'icon';
}

function CheckBadge() {
  return (
    <span className={styles.checkBadge} aria-hidden="true">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </span>
  );
}

export default function CardStylePopover({
  value,
  onChange,
  variant = 'icon',
}: CardStylePopoverProps) {
  const [open, setOpen] = useState(false);
  const [isLightTheme, setIsLightTheme] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const colorStripRef = useHorizontalScroll<HTMLDivElement>();
  const sceneStripRef = useHorizontalScroll<HTMLDivElement>();

  const isCustomized = value.pattern !== 'none' || value.tint !== 'theme';

  useEffect(() => {
    if (!open) return;
    const syncThemeFlag = () => {
      setIsLightTheme(document.documentElement.dataset.canvasTheme === 'light');
    };
    const timer = window.setTimeout(syncThemeFlag, 0);

    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (popRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };

    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !popRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const trayW = Math.min(560, window.innerWidth - 20);
    const trayH = 128;
    const preferredLeft = variant === 'pill' ? rect.left : rect.right - trayW;
    const left = Math.max(10, Math.min(preferredLeft, window.innerWidth - trayW - 10));
    const below = rect.bottom + 8;
    const top =
      below + trayH <= window.innerHeight - 10
        ? below
        : Math.max(10, rect.top - trayH - 8);
    popRef.current.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, [open, variant]);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen((prev) => !prev);
  };

  const setPattern = (pattern: CardPatternId) => {
    onChange({ ...value, pattern });
  };

  const setTint = (tint: CardTintId) => {
    onChange({ ...value, tint });
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        title="Background options"
        aria-label="Background options"
        aria-expanded={open}
        className={
          variant === 'pill'
            ? `${styles.triggerHero} ${isCustomized || open ? styles.triggerHeroActive : ''}`
            : `${styles.triggerIcon} ${isCustomized || open ? styles.triggerIconActive : ''}`
        }
      >
        {/* Google Keep style minimal artist palette icon */}
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.68-.75 1.68-1.68 0-.43-.17-.83-.44-1.13-.27-.29-.43-.68-.43-1.12 0-.93.75-1.68 1.68-1.68H16.5C19.54 16.39 22 13.93 22 10.89 22 5.98 17.52 2 12 2z" />
          <circle cx="7.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="10.5" cy="7.5" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="8" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div
                ref={popRef}
                className={styles.portalAnchor}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <motion.div
                  role="dialog"
                  aria-label="Card background options"
                  className={styles.tray}
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Row 1: Google Keep Solid Matte Colors */}
                  <div
                    ref={colorStripRef}
                    className={`${styles.row} ${styles.scrollStrip}`}
                    role="radiogroup"
                    aria-label="Card color"
                  >
                    {CARD_TINTS.map((tint) => {
                      const active = value.tint === tint.id;
                      const swatchFill = isLightTheme ? tint.lightHex : tint.darkHex;
                      return (
                        <button
                          key={tint.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setTint(tint.id)}
                          title={tint.label}
                          aria-label={tint.label}
                          className={`${styles.colorCircle} ${active ? styles.circleActive : ''}`}
                        >
                          {tint.id === 'theme' ? (
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                              <line x1="3" y1="3" x2="21" y2="21" />
                            </svg>
                          ) : (
                            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                              <circle cx="14" cy="14" r="14" fill={swatchFill} />
                            </svg>
                          )}
                          {active && <CheckBadge />}
                        </button>
                      );
                    })}
                  </div>

                  <div className={styles.divider} />

                  {/* Row 2: Google Keep Minimalist Atmospheric Scenes */}
                  <div
                    ref={sceneStripRef}
                    className={`${styles.row} ${styles.scrollStrip}`}
                    role="radiogroup"
                    aria-label="Card background illustration"
                  >
                    {CARD_PATTERNS.map((pat) => {
                      const active = value.pattern === pat.id;
                      return (
                        <button
                          key={pat.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setPattern(pat.id)}
                          title={pat.label}
                          aria-label={pat.label}
                          className={`${styles.sceneCircle} ${active ? styles.circleActive : ''}`}
                        >
                          <span className={styles.sceneClip}>
                            {pat.id === 'none' ? (
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3" y="3" width="18" height="18" rx="3" />
                                <circle cx="8.5" cy="8.5" r="1.4" />
                                <path d="M21 15l-5-5L5 21" />
                                <line x1="2" y1="2" x2="22" y2="22" />
                              </svg>
                            ) : (
                              <CardPatternLayer pattern={pat.id} variant="thumb" />
                            )}
                          </span>
                          {active && <CheckBadge />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

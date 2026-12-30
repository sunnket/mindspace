'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CARD_PATTERNS,
  CARD_TINTS,
  getCardPatternMeta,
  type CardPatternId,
  type CardTintId,
  type ResolvedCardStyle,
} from '@/lib/cardPatterns';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import styles from './CardStylePopover.module.css';

interface CardStylePopoverProps {
  value: ResolvedCardStyle;
  onChange: (next: ResolvedCardStyle) => void;
  variant?: 'pill' | 'icon';
}

export default function CardStylePopover({
  value,
  onChange,
  variant = 'icon',
}: CardStylePopoverProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const isCustomized = value.pattern !== 'none' || value.tint !== 'theme';
  const activeMeta = getCardPatternMeta(value.pattern);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = () => setOpen(false);

    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !btnRef.current || !popRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const popW = 296;
    const popH = 318;
    const left = Math.max(12, Math.min(rect.right - popW, window.innerWidth - popW - 12));
    const below = rect.bottom + 8;
    const top =
      below + popH <= window.innerHeight - 12
        ? below
        : Math.max(12, rect.top - popH - 8);
    popRef.current.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, [open]);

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
        title={`Card pattern: ${activeMeta.label}`}
        aria-label="Customize card pattern and accent"
        aria-expanded={open}
        className={
          variant === 'pill'
            ? `${styles.triggerPill} ${isCustomized || open ? styles.triggerPillActive : ''}`
            : `${styles.triggerIcon} ${isCustomized || open ? styles.triggerIconActive : ''}`
        }
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M12 7.5 L13.1 10.4 L16 11.5 L13.1 12.6 L12 15.5 L10.9 12.6 L8 11.5 L10.9 10.4 Z" />
        </svg>
        {variant === 'pill' && (
          <span>{value.pattern === 'none' ? 'Card pattern' : activeMeta.label}</span>
        )}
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
                  aria-label="Card pattern and theme"
                  className={styles.popover}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className={styles.header}>
                    <span className={styles.heading}>Card Pattern</span>
                    {isCustomized && (
                      <button
                        type="button"
                        className={styles.resetBtn}
                        onClick={() => onChange({ pattern: 'none', tint: 'theme' })}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className={styles.patternGrid}>
                    {CARD_PATTERNS.map((pat) => {
                      const active = value.pattern === pat.id;
                      return (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => setPattern(pat.id)}
                          title={pat.subtitle}
                          className={`${styles.patternTile} ${active ? styles.patternTileActive : ''}`}
                        >
                          <div className={styles.thumbWell}>
                            {pat.id === 'none' ? (
                              <span className={styles.cleanDash}>None</span>
                            ) : (
                              <CardPatternLayer pattern={pat.id} tint={value.tint} variant="thumb" />
                            )}
                          </div>
                          <span className={styles.tileName}>{pat.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className={styles.tintSection}>
                    <span className={styles.heading}>Card Note Theme</span>
                    <div className={styles.tintRow}>
                      {CARD_TINTS.map((tint) => {
                        const active = value.tint === tint.id;
                        const fillHex = tint.hex || 'var(--accent)';
                        return (
                          <button
                            key={tint.id}
                            type="button"
                            onClick={() => setTint(tint.id)}
                            title={tint.label}
                            aria-label={tint.label}
                            className={`${styles.tintSwatch} ${active ? styles.tintSwatchActive : ''}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                              <circle cx="8" cy="8" r="7" fill={fillHex} />
                              {tint.id === 'theme' && (
                                <circle cx="8" cy="8" r="3" fill="var(--bg-primary)" />
                              )}
                            </svg>
                          </button>
                        );
                      })}
                    </div>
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

'use client';

import React from 'react';
import {
  CARD_PATTERNS,
  CARD_TINTS,
  normalizePatternId,
  normalizeTintId,
  type CardPatternId,
  type CardTintId,
} from '@/lib/cardPatterns';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import { useHorizontalScroll } from '@/hooks/useHorizontalScroll';
import { useCanvasStore } from '@/store/canvasStore';
import { isDarkColor, paperColor } from '@/lib/canvasTheme';
import { Group, Field } from './RailKit';
import styles from './CardPatternRailGroup.module.css';

interface CardPatternRailGroupProps {
  rawPattern: unknown;
  rawTint: unknown;
  onPatch: (kv: { cardPattern?: CardPatternId; cardTint?: CardTintId }) => void;
}

export default function CardPatternRailGroup({
  rawPattern,
  rawTint,
  onPatch,
}: CardPatternRailGroupProps) {
  const canvasBackground = useCanvasStore((s) => s.canvasBackground);
  const isDark = canvasBackground.dark ?? isDarkColor(paperColor(canvasBackground));
  const pattern = normalizePatternId(rawPattern);
  const tint = normalizeTintId(rawTint);
  const colorStripRef = useHorizontalScroll<HTMLDivElement>();
  const sceneStripRef = useHorizontalScroll<HTMLDivElement>();

  return (
    <Group id="card-pattern" label="Background">
      <div className={styles.wrap}>
        <Field label="Color">
          <div ref={colorStripRef} className={styles.colorGrid}>
            {CARD_TINTS.map((t) => {
              const active = t.id === tint;
              const hex = isDark ? t.darkHex : t.lightHex;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  aria-label={t.label}
                  onClick={() => onPatch({ cardTint: t.id })}
                  className={`${styles.circleBtn} ${active ? styles.circleActive : ''}`}
                >
                  {t.id === 'theme' ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                      <line x1="3" y1="3" x2="21" y2="21" />
                    </svg>
                  ) : (
                    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                      <circle cx="14" cy="14" r="14" fill={hex} />
                    </svg>
                  )}
                  {active && (
                    <span className={styles.badge} aria-hidden="true">
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="Scene">
          <div ref={sceneStripRef} className={styles.sceneGrid}>
            {CARD_PATTERNS.map((item) => {
              const active = item.id === pattern;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => onPatch({ cardPattern: item.id })}
                  className={`${styles.circleBtn} ${styles.sceneBtn} ${active ? styles.circleActive : ''}`}
                >
                  <span className={styles.clip}>
                    {item.id === 'none' ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="18" height="18" rx="3" />
                        <line x1="2" y1="2" x2="22" y2="22" />
                      </svg>
                    ) : (
                      <CardPatternLayer pattern={item.id} variant="thumb" />
                    )}
                  </span>
                  {active && (
                    <span className={styles.badge} aria-hidden="true">
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Field>
      </div>
    </Group>
  );
}

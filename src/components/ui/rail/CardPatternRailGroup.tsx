'use client';

import React from 'react';
import {
  CARD_PATTERNS,
  CARD_TINTS,
  isCardPatternId,
  isCardTintId,
  type CardPatternId,
  type CardTintId,
} from '@/lib/cardPatterns';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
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
  const pattern: CardPatternId = isCardPatternId(rawPattern) ? rawPattern : 'none';
  const tint: CardTintId = isCardTintId(rawTint) ? rawTint : 'theme';

  return (
    <Group id="card-pattern" label="Card Pattern">
      <div className={styles.wrap}>
        <div className={styles.grid}>
          {CARD_PATTERNS.map((item) => {
            const active = item.id === pattern;
            return (
              <button
                key={item.id}
                type="button"
                title={item.subtitle}
                onClick={() => onPatch({ cardPattern: item.id })}
                className={`${styles.tile} ${active ? styles.tileActive : ''}`}
              >
                <div className={styles.preview}>
                  {item.id === 'none' ? (
                    <span className={styles.noneText}>Clean</span>
                  ) : (
                    <CardPatternLayer pattern={item.id} tint={tint} variant="thumb" />
                  )}
                </div>
                <span className={styles.label}>{item.label}</span>
              </button>
            );
          })}
        </div>

        <Field label="Pattern tint">
          <div className={styles.tintRow}>
            {CARD_TINTS.map((t) => {
              const active = t.id === tint;
              const fillHex = t.hex || 'var(--accent)';
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  aria-label={t.label}
                  onClick={() => onPatch({ cardTint: t.id })}
                  className={`${styles.tintBtn} ${active ? styles.tintBtnActive : ''}`}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="8" cy="8" r="7" fill={fillHex} />
                    {t.id === 'theme' && <circle cx="8" cy="8" r="3" fill="var(--bg-primary)" />}
                  </svg>
                </button>
              );
            })}
          </div>
        </Field>
      </div>
    </Group>
  );
}

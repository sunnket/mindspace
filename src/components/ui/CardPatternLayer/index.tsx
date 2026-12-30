'use client';

import React, { useId } from 'react';
import type { CardPatternId, CardTintId } from '@/lib/cardPatterns';
import PatternDefs from './PatternDefs';
import HeroWatermark from './HeroWatermark';
import styles from './CardPatternLayer.module.css';

interface CardPatternLayerProps {
  pattern: CardPatternId;
  tint?: CardTintId;
  variant?: 'card' | 'hero' | 'note' | 'thumb';
}

const TINT_CLASS: Record<CardTintId, string> = {
  theme: styles.tintTheme,
  amber: styles.tintAmber,
  rose: styles.tintRose,
  sage: styles.tintSage,
  ocean: styles.tintOcean,
  lilac: styles.tintLilac,
  gold: styles.tintGold,
};

export default function CardPatternLayer({
  pattern,
  tint = 'theme',
  variant = 'card',
}: CardPatternLayerProps) {
  const rawId = useId().replace(/:/g, '');
  const patternDomId = `card-pat-${pattern}-${rawId}`;

  if (pattern === 'none' && tint === 'theme') {
    return null;
  }

  const variantClass =
    variant === 'hero'
      ? styles.variantHero
      : variant === 'note'
        ? styles.variantNote
        : variant === 'thumb'
          ? styles.variantThumb
          : '';

  return (
    <div className={`${styles.layer} ${TINT_CLASS[tint]} ${variantClass}`} aria-hidden="true">
      {tint !== 'theme' && <div className={styles.wash} />}

      {pattern !== 'none' && (
        <svg className={styles.tileSvg} width="100%" height="100%">
          <defs>
            <PatternDefs
              patternId={patternDomId}
              pattern={pattern}
              compact={variant === 'thumb'}
            />
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternDomId})`} />
        </svg>
      )}

      {variant === 'hero' && <HeroWatermark pattern={pattern} />}
    </div>
  );
}

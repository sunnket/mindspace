'use client';

import React from 'react';
import {
  normalizePatternId,
  normalizeTintId,
  type CardPatternId,
  type CardTintId,
} from '@/lib/cardPatterns';
import SceneArtwork from './SceneArtwork';
import styles from './CardPatternLayer.module.css';

interface CardPatternLayerProps {
  pattern: CardPatternId | string;
  tint?: CardTintId | string;
  variant?: 'card' | 'hero' | 'note' | 'thumb';
}

const TINT_FILL_CLASS: Record<Exclude<CardTintId, 'theme'>, string> = {
  coral: styles.tintCoral,
  peach: styles.tintPeach,
  sand: styles.tintSand,
  mint: styles.tintMint,
  sage: styles.tintSage,
  fog: styles.tintFog,
  storm: styles.tintStorm,
  dusk_plum: styles.tintDuskPlum,
  blossom: styles.tintBlossom,
  clay: styles.tintClay,
  chalk: styles.tintChalk,
};

export default function CardPatternLayer({
  pattern,
  tint = 'theme',
  variant = 'card',
}: CardPatternLayerProps) {
  const cleanPattern = normalizePatternId(pattern);
  const cleanTint = normalizeTintId(tint);

  if (variant === 'thumb') {
    return (
      <div className={styles.thumbArt} aria-hidden="true">
        <SceneArtwork scene={cleanPattern} thumb />
      </div>
    );
  }

  if (cleanPattern === 'none' && cleanTint === 'theme') {
    return null;
  }

  const artClass =
    variant === 'hero'
      ? styles.heroArt
      : variant === 'note'
        ? styles.noteArt
        : styles.cornerArt;

  return (
    <div className={styles.layer} aria-hidden="true">
      {cleanTint !== 'theme' && (
        <div className={`${styles.solidFill} ${TINT_FILL_CLASS[cleanTint]}`} />
      )}
      {cleanPattern !== 'none' && (
        <div className={artClass}>
          <SceneArtwork scene={cleanPattern} />
        </div>
      )}
    </div>
  );
}

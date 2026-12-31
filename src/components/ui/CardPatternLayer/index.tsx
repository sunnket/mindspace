'use client';

import React from 'react';
import {
  getCardTintMeta,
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

  const tintMeta = getCardTintMeta(cleanTint);
  const artClass =
    variant === 'hero'
      ? styles.heroArt
      : variant === 'note'
        ? styles.noteArt
        : styles.cornerArt;

  return (
    <div className={styles.layer} aria-hidden="true">
      {cleanTint !== 'theme' && (
        <div
          className={styles.solidFill}
          style={
            {
              '--tint-dark': tintMeta.darkHex,
              '--tint-light': tintMeta.lightHex,
            } as React.CSSProperties
          }
        />
      )}
      {cleanPattern !== 'none' && (
        <div className={artClass}>
          <SceneArtwork scene={cleanPattern} />
        </div>
      )}
    </div>
  );
}

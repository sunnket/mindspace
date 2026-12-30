'use client';

import React from 'react';
import type { CardPatternId } from '@/lib/cardPatterns';
import styles from './CardPatternLayer.module.css';

interface HeroWatermarkProps {
  pattern: CardPatternId;
}

export default function HeroWatermark({ pattern }: HeroWatermarkProps) {
  if (pattern === 'none') return null;

  if (pattern === 'monarch') {
    return (
      <svg viewBox="0 0 340 270" className={styles.heroWatermark} aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          {/* Editorial filigree monarch wing + constellation network matching the hero showcase */}
          <path d="M92 178 C36 96, 10 116, 30 172 C44 206, 72 194, 92 182 Z" strokeWidth="1.35" />
          <path d="M92 178 C148 92, 198 112, 174 170 C158 206, 118 194, 92 182 Z" strokeWidth="1.35" />
          <path d="M92 184 C52 198, 40 238, 68 248 C84 252, 90 218, 92 192 Z" strokeWidth="1.2" />
          <path d="M92 184 C132 198, 148 238, 118 248 C102 252, 94 218, 92 192 Z" strokeWidth="1.2" />
          {/* Delicate wing filigree ribs */}
          <path d="M92 156 L92 212 M92 162 C82 142, 70 138, 62 142 M92 162 C104 142, 116 138, 124 142" strokeWidth="1.1" />
          <path d="M40 144 C58 152, 74 164, 90 178 M162 134 C138 148, 114 162, 94 178 M152 162 C132 168, 112 174, 94 180" strokeWidth="0.85" strokeOpacity="0.6" />
          {/* Constellation threads radiating right */}
          <path d="M168 124 L218 96 L274 128 L318 104 M218 96 L242 156 L296 184 M174 170 L242 156 L214 216 L278 232" strokeWidth="0.85" strokeDasharray="3 4" strokeOpacity="0.65" />
          <circle cx="218" cy="96" r="2.8" fill="currentColor" stroke="none" />
          <circle cx="274" cy="128" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="242" cy="156" r="2.6" fill="currentColor" stroke="none" />
          <circle cx="214" cy="216" r="2" fill="currentColor" stroke="none" />
          <circle cx="296" cy="184" r="1.8" fill="currentColor" stroke="none" />
        </g>
      </svg>
    );
  }

  if (pattern === 'cherish') {
    return (
      <svg viewBox="0 0 340 270" className={styles.heroWatermark} aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M104 162 C104 132, 56 126, 56 160 C56 192, 104 218, 104 232 C104 218, 152 192, 152 160 C152 126, 104 132, 104 162 Z" strokeWidth="1.35" />
          <path d="M168 134 C168 116, 140 112, 140 132 C140 150, 168 166, 168 174 C168 166, 196 150, 196 132 C196 112, 168 116, 168 134 Z" strokeWidth="1.1" transform="rotate(14 168 144)" />
          <path d="M152 196 Q216 164 286 206" strokeWidth="0.9" strokeDasharray="3 4" strokeOpacity="0.65" />
          <circle cx="218" cy="180" r="2.4" fill="currentColor" stroke="none" />
          <circle cx="286" cy="206" r="2.2" fill="currentColor" stroke="none" />
        </g>
      </svg>
    );
  }

  return null;
}

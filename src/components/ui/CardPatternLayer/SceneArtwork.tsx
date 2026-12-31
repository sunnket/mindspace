'use client';

import React from 'react';
import type { CardPatternId } from '@/lib/cardPatterns';
import { SIGNATURE_SCENES, isSignatureScene } from './signatureScenes';
import { ATELIER_NATURE_SCENES, isAtelierNatureScene } from './atelierNatureScenes';
import { ATELIER_CLASSIC_SCENES, isAtelierClassicScene } from './atelierClassicScenes';
import { ATELIER_HARMONY_SCENES, isAtelierHarmonyScene } from './atelierHarmonyScenes';

interface SceneArtworkProps {
  scene: CardPatternId;
  thumb?: boolean;
}

/**
 * Single, non-repeating minimalist flat/tonal editorial illustrations inspired
 * by Google Keep's atmospheric card backgrounds. On cards these sit quietly in
 * a single corner (< 38% of card area) at low opacity; in picker circles
 * (`thumb`) they render as crisp circular thumbnails.
 */
export default function SceneArtwork({ scene, thumb = false }: SceneArtworkProps) {
  if (scene === 'none') return null;
  if (isSignatureScene(scene)) return SIGNATURE_SCENES[scene](thumb);
  if (isAtelierNatureScene(scene)) return ATELIER_NATURE_SCENES[scene](thumb);
  if (isAtelierClassicScene(scene)) return ATELIER_CLASSIC_SCENES[scene](thumb);
  if (isAtelierHarmonyScene(scene)) return ATELIER_HARMONY_SCENES[scene](thumb);

  if (scene === 'vinyl') {
    // Inspired by Google Keep's Music / Vinyl & Arch card background
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#354247" />}
        <rect x="0" y="96" width="160" height="16" fill="#9A4D49" opacity={thumb ? 0.72 : 0.45} />
        <circle cx="84" cy="96" r="54" fill="#222629" opacity={thumb ? 0.92 : 0.65} />
        <circle cx="84" cy="96" r="42" fill="none" stroke="#8CA0A6" strokeWidth="1" opacity="0.32" />
        <circle cx="84" cy="96" r="30" fill="none" stroke="#8CA0A6" strokeWidth="1" opacity="0.28" />
        <path d="M62 160 V94 A22 22 0 0 1 106 94 V160 Z" fill="#2A8F8E" opacity={thumb ? 0.95 : 0.7} />
      </svg>
    );
  }

  if (scene === 'dusk') {
    // Serene layered twilight hills & winding valley road
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#263B59" />}
        <circle cx="116" cy="46" r="10" fill="#E8C27A" opacity={thumb ? 0.85 : 0.55} />
        <path d="M0 112 Q52 78 112 104 T160 96 V160 H0 Z" fill="#465C7A" opacity={thumb ? 0.9 : 0.55} />
        <path d="M0 128 Q64 98 160 122 V160 H0 Z" fill="#9C6436" opacity={thumb ? 0.92 : 0.62} />
        <path d="M58 160 Q78 134 108 122 Q88 138 82 160 Z" fill="#D4A359" opacity={thumb ? 0.75 : 0.45} />
      </svg>
    );
  }

  if (scene === 'botanical') {
    // Minimalist overlapping sage & emerald botanical leaves
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#5A2828" />}
        <path d="M160 160 C88 156, 56 106, 84 48 C126 68, 156 108, 160 160 Z" fill="#245C46" opacity={thumb ? 0.95 : 0.68} />
        <path d="M148 160 C108 132, 106 88, 138 56 C158 84, 162 124, 148 160 Z" fill="#3B8263" opacity={thumb ? 0.88 : 0.56} />
        <circle cx="72" cy="116" r="14" fill="#B84A39" opacity={thumb ? 0.9 : 0.55} />
      </svg>
    );
  }

  if (scene === 'notes') {
    // Clean geometric architectural pencil / nib facets
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#463878" />}
        <polygon points="84,34 118,92 118,160 50,160 50,92" fill="#6353A6" opacity={thumb ? 0.92 : 0.6} />
        <polygon points="84,34 118,92 84,160" fill="#33285E" opacity={thumb ? 0.85 : 0.52} />
        <polygon points="84,34 95,54 73,54" fill="#B8ACE8" opacity={thumb ? 0.9 : 0.6} />
      </svg>
    );
  }

  if (scene === 'pines') {
    // Slender umbrella-pine silhouettes against a warm mauve dusk band
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#614252" />}
        <path d="M0 126 Q84 110 160 130 V160 H0 Z" fill="#3B2A3D" opacity={thumb ? 0.95 : 0.65} />
        <path d="M74 130 L77 76 M114 128 L112 64" stroke="#2D2033" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="76" cy="72" rx="26" ry="9" fill="#2D2033" opacity={thumb ? 0.95 : 0.72} />
        <ellipse cx="113" cy="60" rx="30" ry="10" fill="#2D2033" opacity={thumb ? 0.95 : 0.72} />
      </svg>
    );
  }

  if (scene === 'coast') {
    // Serene coastal horizon & minimalist geometric parasol arc
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#224461" />}
        <path d="M0 118 H160 V160 H0 Z" fill="#18324A" opacity={thumb ? 0.92 : 0.58} />
        <path d="M36 96 A48 36 0 0 1 132 96 Z" fill="#4E89AE" opacity={thumb ? 0.92 : 0.64} />
        <line x1="84" y1="96" x2="80" y2="152" stroke="#8FB8D0" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      </svg>
    );
  }

  if (scene === 'cinema') {
    // Subtle diagonal architectural film strip
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#5C5852" />}
        <g transform="rotate(24 92 92)" opacity={thumb ? 0.9 : 0.62}>
          <rect x="64" y="10" width="48" height="160" fill="#2E2C29" />
          <rect x="74" y="24" width="28" height="24" rx="2" fill="#7A746B" />
          <rect x="74" y="58" width="28" height="24" rx="2" fill="#7A746B" />
          <rect x="74" y="92" width="28" height="24" rx="2" fill="#7A746B" />
          <rect x="74" y="126" width="28" height="24" rx="2" fill="#7A746B" />
        </g>
      </svg>
    );
  }

  if (scene === 'nocturne') {
    // Quiet palm frond silhouette & single evening star
    return (
      <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {thumb && <rect width="160" height="160" fill="#2A2D45" />}
        <circle cx="56" cy="52" r="2.2" fill="#C5CAE8" opacity="0.7" />
        <path d="M118 160 Q114 118 106 88" stroke="#4D5378" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M106 88 Q74 80 58 98 M106 88 Q76 64 56 72 M106 88 Q104 54 92 44 M106 88 Q132 58 148 66 M106 88 Q136 78 152 96" stroke="#4D5378" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  // 'monarch' — Single quiet corner butterfly wing silhouette + 3 subtle stardust nodes (no repeating grid)
  return (
    <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {thumb && <rect width="160" height="160" fill="#241C17" />}
      <g fill="none" stroke="#D89A6E" strokeLinecap="round" strokeLinejoin="round">
        <path d="M58 112 C22 58, 10 74, 24 110 C34 132, 48 122, 58 114 Z" fill="#D89A6E" fillOpacity={thumb ? 0.22 : 0.14} strokeWidth="1.3" />
        <path d="M58 112 C94 56, 128 70, 112 108 C100 132, 74 122, 58 114 Z" fill="#D89A6E" fillOpacity={thumb ? 0.26 : 0.16} strokeWidth="1.3" />
        <path d="M58 116 C34 126, 28 150, 46 154 C54 156, 57 136, 58 120 Z" strokeWidth="1.1" />
        <path d="M58 116 C82 126, 92 150, 74 154 C64 156, 60 136, 58 120 Z" strokeWidth="1.1" />
        <path d="M108 78 L134 58 L148 74" strokeWidth="0.85" strokeDasharray="2.5 3.5" strokeOpacity="0.65" />
        <circle cx="134" cy="58" r="2" fill="#D89A6E" stroke="none" />
        <circle cx="148" cy="74" r="1.5" fill="#D89A6E" stroke="none" />
      </g>
    </svg>
  );
}

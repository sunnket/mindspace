'use client';

import React from 'react';
import type { CardPatternId } from '@/lib/cardPatterns';

interface PatternDefsProps {
  patternId: string;
  pattern: CardPatternId;
  compact?: boolean;
}

export default function PatternDefs({ patternId, pattern, compact = false }: PatternDefsProps) {
  const scale = compact ? 0.56 : 1;

  if (pattern === 'monarch') {
    const size = 128 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
          {/* Delicate butterfly motif + internal wing veins */}
          <path d="M44 52 C26 30, 10 38, 18 56 C23 66, 36 62, 44 56 Z" />
          <path d="M44 52 C62 30, 78 38, 70 56 C65 66, 52 62, 44 56 Z" />
          <path d="M44 56 C28 62, 22 78, 33 82 C40 84, 43 70, 44 60 Z" />
          <path d="M44 56 C60 62, 66 78, 55 82 C48 84, 45 70, 44 60 Z" />
          <path d="M44 45 L44 66 M44 47 C40 40, 36 39, 34 40 M44 47 C48 40, 52 39, 54 40" />
          <path d="M24 46 C31 48, 37 51, 43 53 M64 46 C57 48, 51 51, 45 53" strokeOpacity="0.55" />
          {/* Constellation filaments & stardust nodes */}
          <path d="M74 22 L98 34 L114 18 M98 34 L106 62 L84 84 L112 104" strokeWidth="0.8" strokeDasharray="2 3" strokeOpacity="0.65" />
          <circle cx="74" cy="22" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="98" cy="34" r="2" fill="currentColor" stroke="none" />
          <circle cx="106" cy="62" r="1.3" fill="currentColor" stroke="none" />
          <circle cx="84" cy="84" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="20" cy="104" r="1.4" fill="currentColor" stroke="none" />
          <path d="M18 18 L20 13 L22 18 L27 20 L22 22 L20 27 L18 22 L13 20 Z" strokeWidth="0.85" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'cherish') {
    const size = 112 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          {/* Hand-inked monoline heart */}
          <path d="M30 38 C30 31, 19 29, 19 37 C19 44, 30 50, 30 53 C30 50, 41 44, 41 37 C41 29, 30 31, 30 38 Z" />
          {/* Tilted petite sketch heart */}
          <path d="M82 26 C82 21, 74 20, 74 25 C74 30, 82 35, 82 37 C82 35, 90 30, 90 25 C90 20, 82 21, 82 26 Z" transform="rotate(14 82 28)" />
          {/* Minimal love-note envelope */}
          <rect x="64" y="70" width="26" height="18" rx="3" strokeWidth="1" />
          <path d="M65 72 L77 81 L89 72" strokeWidth="1" />
          {/* Micro heart + delicate dotted trail */}
          <path d="M28 84 C28 81, 23 80, 23 84 C23 87, 28 90, 28 92 C28 90, 33 87, 33 84 C33 80, 28 81, 28 84 Z" transform="rotate(-12 28 86)" strokeWidth="1" />
          <path d="M40 88 Q50 82 58 84" strokeDasharray="1.8 3" strokeWidth="0.9" strokeOpacity="0.65" />
          <path d="M53 16 L54.5 12 L56 16 L60 17.5 L56 19 L54.5 23 L53 19 L49 17.5 Z" strokeWidth="0.85" strokeOpacity="0.75" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'joy') {
    const size = 118 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          {/* Laughing monoline sketch expression (happy arched eyes + open grin + tiny joy drops) */}
          <circle cx="32" cy="34" r="13" />
          <path d="M26 31 Q28.5 28 31 31" />
          <path d="M33 31 Q35.5 28 38 31" />
          <path d="M26 36 C28 42, 36 42, 38 36 Z" />
          <path d="M21 35 C19 36, 18.5 38, 20.5 38.5" strokeWidth="0.95" />
          <path d="M43 35 C45 36, 45.5 38, 43.5 38.5" strokeWidth="0.95" />
          {/* Warm wink smile sketch */}
          <circle cx="86" cy="30" r="11" transform="rotate(8 86 30)" />
          <circle cx="82.5" cy="27.5" r="1" fill="currentColor" stroke="none" />
          <path d="M88 27.5 Q90 25.5 92 27.5" />
          <path d="M81.5 33 Q86 37.5 90.5 33" />
          {/* Serene happy crescent face */}
          <circle cx="76" cy="84" r="11.5" />
          <path d="M71 82 Q73 79.5 75 82 M77 82 Q79 79.5 81 82" />
          <path d="M71.5 87 Q76 91 80.5 87" />
          {/* Minimal speech bubble & sparkle accents */}
          <path d="M20 78 C20 72, 38 72, 38 78 C38 83, 30 84, 25 84 L21 88 L22 83 C20.5 82, 20 80, 20 78 Z" strokeWidth="1" />
          <path d="M26 78 Q29 81 32 78" strokeWidth="1" />
          <path d="M56 54 L57.5 50 L59 54 L63 55.5 L59 57 L57.5 61 L56 57 L52 55.5 Z" strokeWidth="0.85" strokeOpacity="0.8" />
          <circle cx="102" cy="62" r="1.2" fill="currentColor" stroke="none" opacity="0.65" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'atelier') {
    const size = 128 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          {/* WhatsApp-inspired fine-line studio doodles: coffee cup, fountain nib, bulb, paper plane, moon, music note */}
          {/* Coffee cup + steam */}
          <path d="M18 32 H34 V40 C34 45, 18 45, 18 40 Z" />
          <path d="M34 34 H37 C39 34, 39 39, 37 39 H34" />
          <path d="M23 28 Q24 25 23 23 M29 28 Q30 25 29 23" strokeWidth="0.95" />
          {/* Paper airplane */}
          <path d="M74 26 L96 18 L87 39 L83 31 L74 26 Z M83 31 L96 18" />
          {/* Idea lightbulb */}
          <path d="M84 78 C84 71, 96 71, 96 78 C96 82, 93 84, 93 87 H87 C87 84, 84 82, 84 78 Z" />
          <path d="M88 90 H92 M90 66 V68 M100 72 L98.5 73.5 M80 72 L81.5 73.5" strokeWidth="0.95" />
          {/* Open notebook */}
          <path d="M20 86 Q28 83 34 86 Q40 83 48 86 V102 Q40 99 34 102 Q28 99 20 102 Z M34 86 V102" />
          {/* Crescent moon + star + music note */}
          <path d="M58 50 A8 8 0 1 1 50 62 A6.5 6.5 0 1 0 58 50 Z" />
          <path d="M106 104 V92 L115 90 V102" strokeWidth="1" />
          <circle cx="104.5" cy="104" r="2" />
          <circle cx="113.5" cy="102" r="2" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'flora') {
    const size = 116 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 96 C28 70, 46 48, 66 24" />
          <path d="M32 74 C22 68, 22 56, 35 58 C38 66, 36 72, 32 74 Z" />
          <path d="M45 56 C56 58, 62 48, 52 43 C46 46, 45 52, 45 56 Z" />
          <path d="M55 39 C47 33, 49 22, 60 26 C61 33, 58 37, 55 39 Z" />
          <circle cx="88" cy="80" r="3" />
          <path d="M88 70 C91 73, 91 76, 88 77 C85 76, 85 73, 88 70 Z" />
          <path d="M98 80 C95 83, 92 83, 91 80 C92 77, 95 77, 98 80 Z" />
          <path d="M88 90 C85 87, 85 84, 88 83 C91 84, 91 87, 88 90 Z" />
          <path d="M78 80 C81 77, 84 77, 85 80 C84 83, 81 83, 78 80 Z" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'celestial') {
    const size = 124 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="0.95" strokeLinecap="round">
          <circle cx="46" cy="46" r="24" strokeDasharray="3 3" strokeOpacity="0.6" />
          <ellipse cx="46" cy="46" rx="32" ry="12" transform="rotate(-24 46 46)" />
          <path d="M46 38 L48 44 L54 46 L48 48 L46 54 L44 48 L38 46 L44 44 Z" />
          <path d="M84 22 L104 38 L94 66 L112 88" strokeDasharray="2 2.5" strokeOpacity="0.7" />
          <circle cx="84" cy="22" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="104" cy="38" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="94" cy="66" r="2.1" fill="currentColor" stroke="none" />
          <circle cx="24" cy="98" r="1.6" fill="currentColor" stroke="none" />
        </g>
      </pattern>
    );
  }

  if (pattern === 'topo') {
    const size = 120 * scale;
    return (
      <pattern id={patternId} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
        <g fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
          <path d="M0 24 C30 10, 56 42, 86 26 C102 18, 110 20, 120 24" />
          <path d="M0 52 C28 38, 62 68, 92 50 C106 42, 114 46, 120 52" strokeOpacity="0.75" />
          <path d="M0 82 C34 96, 64 66, 96 84 C108 90, 114 86, 120 82" />
          <path d="M0 106 C32 116, 68 94, 120 106" strokeOpacity="0.6" />
        </g>
      </pattern>
    );
  }

  // 'waves' — Seigaiha geometric whisper
  const size = 88 * scale;
  return (
    <pattern id={patternId} width={size} height={size * 0.5} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
      <g fill="none" stroke="currentColor" strokeWidth="0.95" strokeLinecap="round">
        <path d="M0 44 A44 44 0 0 1 88 44" />
        <path d="M12 44 A32 32 0 0 1 76 44" strokeOpacity="0.72" />
        <path d="M24 44 A20 20 0 0 1 64 44" strokeOpacity="0.48" />
      </g>
    </pattern>
  );
}

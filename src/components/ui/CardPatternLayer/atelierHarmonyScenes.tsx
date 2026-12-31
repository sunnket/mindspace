'use client';

import React from 'react';
import type { AtelierHarmonySceneId, CardPatternId } from '@/lib/cardPatterns';

const op = (thumb: boolean, t: number, c: number): number => (thumb ? t : c);

function wrapSvg(children: React.ReactNode): React.ReactElement {
  return (
    <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {children}
    </svg>
  );
}

function renderStarfall(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#131832" />}
      <line x1="142" y1="38" x2="76" y2="96" stroke="#F7E3B5" strokeWidth="2.4" strokeLinecap="round" opacity={op(thumb, 0.9, 0.65)} />
      <line x1="148" y1="76" x2="102" y2="116" stroke="#C8D6F8" strokeWidth="1.7" strokeLinecap="round" opacity={op(thumb, 0.78, 0.52)} />
      <path d="M74 88 L77 94 L83 97 L77 100 L74 106 L71 100 L65 97 L71 94 Z" fill="#FFF4D4" opacity={op(thumb, 0.96, 0.74)} />
      <path d="M100 110 L102 115 L107 117 L102 119 L100 124 L98 119 L93 117 L98 115 Z" fill="#E3ECFF" opacity={op(thumb, 0.9, 0.66)} />
      <path d="M124 122 L126 126 L130 128 L126 130 L124 134 L122 130 L118 128 L122 126 Z" fill="#F7E3B5" opacity={op(thumb, 0.85, 0.6)} />
      <circle cx="56" cy="66" r="1.8" fill="#E3ECFF" opacity={0.75} />
      <circle cx="98" cy="54" r="1.5" fill="#FFF4D4" opacity={0.7} />
    </>
  );
}

function renderStarlight(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#172042" />}
      <path d="M24 118 C58 92 94 126 138 96" stroke="#6F8CE0" strokeWidth="3.2" strokeLinecap="round" fill="none" opacity={op(thumb, 0.68, 0.45)} />
      <path d="M40 134 C76 112 108 140 152 114" stroke="#9DB5F6" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity={op(thumb, 0.58, 0.4)} />
      <circle cx="108" cy="68" r="20" fill="#F6D57E" opacity={op(thumb, 0.25, 0.18)} />
      <path d="M108 48 L112 64 L128 68 L112 72 L108 88 L104 72 L88 68 L104 64 Z" fill="#FCE7A8" opacity={op(thumb, 0.96, 0.74)} />
      <path d="M64 70 L66.5 76.5 L73 79 L66.5 81.5 L64 88 L61.5 81.5 L55 79 L61.5 76.5 Z" fill="#E4ECFF" opacity={op(thumb, 0.9, 0.65)} />
      <circle cx="136" cy="48" r="2" fill="#FCE7A8" opacity={0.8} />
    </>
  );
}

function renderNebula(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#231636" />}
      <ellipse cx="102" cy="98" rx="46" ry="26" transform="rotate(-24 102 98)" fill="#A569E8" opacity={op(thumb, 0.36, 0.24)} />
      <ellipse cx="106" cy="102" rx="30" ry="16" transform="rotate(-24 106 102)" fill="#F08CAE" opacity={op(thumb, 0.38, 0.25)} />
      <path d="M96 74 L99 83 L108 86 L99 89 L96 98 L93 89 L84 86 L93 83 Z" fill="#FFF2DC" opacity={op(thumb, 0.96, 0.74)} />
      <path d="M126 96 L128 102 L134 104 L128 106 L126 112 L124 106 L118 104 L124 102 Z" fill="#F9D8E6" opacity={op(thumb, 0.92, 0.68)} />
      <path d="M74 110 L76 115 L81 117 L76 119 L74 124 L72 119 L67 117 L72 115 Z" fill="#E5D4FF" opacity={op(thumb, 0.9, 0.64)} />
      <circle cx="116" cy="68" r="2" fill="#FFF2DC" opacity={0.8} />
      <circle cx="84" cy="134" r="1.8" fill="#E5D4FF" opacity={0.75} />
    </>
  );
}

function renderTidal(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#0F2D3D" />}
      <path d="M0 106 Q40 84 80 104 T160 98 V160 H0 Z" fill="#1C5D78" opacity={op(thumb, 0.9, 0.6)} />
      <path d="M0 124 Q46 100 92 122 T160 116 V160 H0 Z" fill="#2A85A0" opacity={op(thumb, 0.92, 0.65)} />
      <path d="M0 142 Q52 120 106 140 T160 134 V160 H0 Z" fill="#5CC0CE" opacity={op(thumb, 0.9, 0.62)} />
      <path d="M12 103 Q42 88 74 101 M34 121 Q66 106 98 119" stroke="#E8FAFC" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.85, 0.58)} />
    </>
  );
}

function renderSurf(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#142838" />}
      <circle cx="114" cy="54" r="14" fill="#F2E4C6" opacity={op(thumb, 0.88, 0.58)} />
      <path d="M0 98 H160 V160 H0 Z" fill="#1D4968" opacity={op(thumb, 0.88, 0.56)} />
      <path d="M24 160 C46 124 94 112 160 116 V160 Z" fill="#C9A27A" opacity={op(thumb, 0.9, 0.6)} />
      <path d="M22 158 C44 122 94 110 160 114" stroke="#F4FBFC" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity={op(thumb, 0.92, 0.68)} />
      <path d="M10 140 C38 108 88 98 160 102" stroke="#9AD7E8" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity={op(thumb, 0.78, 0.52)} />
    </>
  );
}

function renderAbyss(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#0B2536" />}
      <polygon points="84,0 116,0 68,160 32,160" fill="#64C7D8" opacity={op(thumb, 0.28, 0.2)} />
      <polygon points="122,0 148,0 108,160 82,160" fill="#64C7D8" opacity={op(thumb, 0.22, 0.16)} />
      <path d="M24 112 C62 88 104 128 148 96" stroke="#7AE0EE" strokeWidth="2.8" fill="none" strokeLinecap="round" opacity={op(thumb, 0.88, 0.62)} />
      <path d="M36 134 C76 112 114 146 154 120" stroke="#48A9C5" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.82, 0.56)} />
      <circle cx="118" cy="76" r="3" fill="#CFF9FF" opacity={op(thumb, 0.85, 0.58)} />
      <circle cx="128" cy="62" r="2" fill="#CFF9FF" opacity={op(thumb, 0.75, 0.5)} />
    </>
  );
}

function renderSymphony(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2A1E2C" />}
      <g stroke="#E5C07B" strokeWidth="1.2" fill="none" opacity={op(thumb, 0.65, 0.46)}>
        <path d="M18 118 Q84 82 156 108" />
        <path d="M18 126 Q84 90 156 116" />
        <path d="M18 134 Q84 98 156 124" />
        <path d="M18 142 Q84 106 156 132" />
      </g>
      <g fill="#F6DC9F" stroke="#F6DC9F" opacity={op(thumb, 0.95, 0.7)}>
        <ellipse cx="78" cy="112" rx="6.5" ry="4.8" transform="rotate(-18 78 112)" />
        <ellipse cx="108" cy="104" rx="6.5" ry="4.8" transform="rotate(-18 108 104)" />
        <line x1="83.5" y1="110" x2="83.5" y2="74" strokeWidth="2.4" />
        <line x1="113.5" y1="102" x2="113.5" y2="66" strokeWidth="2.4" />
        <path d="M83.5 74 L113.5 66 L113.5 73 L83.5 81 Z" stroke="none" />
      </g>
    </>
  );
}

function renderPiano(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#1E1E24" />}
      <rect x="44" y="84" width="104" height="64" rx="6" fill="#F4EFE6" opacity={op(thumb, 0.94, 0.68)} />
      <g stroke="#2A2A32" strokeWidth="1.4" opacity={op(thumb, 0.55, 0.4)}>
        <line x1="64" y1="84" x2="64" y2="148" />
        <line x1="84" y1="84" x2="84" y2="148" />
        <line x1="104" y1="84" x2="104" y2="148" />
        <line x1="124" y1="84" x2="124" y2="148" />
      </g>
      <g fill="#1B1B22" opacity={op(thumb, 0.96, 0.78)}>
        <rect x="58" y="84" width="11" height="38" rx="2" />
        <rect x="78" y="84" width="11" height="38" rx="2" />
        <rect x="118" y="84" width="11" height="38" rx="2" />
      </g>
      <text x="108" y="66" fill="#E8C27A" fontSize="20" opacity={op(thumb, 0.9, 0.62)}>♩</text>
    </>
  );
}

function renderAcoustic(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#362218" />}
      <circle cx="106" cy="110" r="36" fill="#1E120C" opacity={op(thumb, 0.9, 0.62)} />
      <circle cx="106" cy="110" r="42" fill="none" stroke="#DFA466" strokeWidth="2.4" opacity={op(thumb, 0.88, 0.6)} />
      <circle cx="106" cy="110" r="47" fill="none" stroke="#DFA466" strokeWidth="1" strokeDasharray="3 3" opacity={op(thumb, 0.72, 0.48)} />
      <g stroke="#F5DEC0" strokeWidth="1.3" opacity={op(thumb, 0.9, 0.64)}>
        <line x1="92" y1="24" x2="92" y2="160" />
        <line x1="101" y1="24" x2="101" y2="160" />
        <line x1="111" y1="24" x2="111" y2="160" />
        <line x1="120" y1="24" x2="120" y2="160" />
      </g>
    </>
  );
}

export const ATELIER_HARMONY_SCENES: Record<AtelierHarmonySceneId, (thumb: boolean) => React.ReactElement> = {
  starfall: renderStarfall,
  starlight: renderStarlight,
  nebula: renderNebula,
  tidal: renderTidal,
  surf: renderSurf,
  abyss: renderAbyss,
  symphony: renderSymphony,
  piano: renderPiano,
  acoustic: renderAcoustic,
};

export function isAtelierHarmonyScene(id: CardPatternId): id is AtelierHarmonySceneId {
  return id in ATELIER_HARMONY_SCENES;
}

'use client';

import React from 'react';
import type { AtelierClassicSceneId, CardPatternId } from '@/lib/cardPatterns';

const op = (thumb: boolean, t: number, c: number): number => (thumb ? t : c);

function wrapSvg(children: React.ReactNode): React.ReactElement {
  return (
    <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {children}
    </svg>
  );
}

function renderEclipse(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#161422" />}
      <circle cx="98" cy="96" r="42" fill="none" stroke="#F4C77B" strokeWidth="2.5" opacity={op(thumb, 0.5, 0.35)} />
      <circle cx="98" cy="96" r="32" fill="#F4C77B" opacity={op(thumb, 0.92, 0.62)} />
      <circle cx="93" cy="93" r="29" fill={thumb ? '#161422' : '#0E0D14'} opacity={op(thumb, 0.98, 0.85)} />
      <path d="M122 72 L126 80 L134 84 L126 88 L122 96 L118 88 L110 84 L118 80 Z" fill="#FFF3D6" opacity={op(thumb, 0.95, 0.72)} />
    </>
  );
}

function renderLighthouse(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#182B3D" />}
      <polygon points="108,64 20,34 20,86" fill="#F6D78E" opacity={op(thumb, 0.52, 0.36)} />
      <path d="M68 160 Q110 132 160 144 V160 Z" fill="#2A445E" opacity={op(thumb, 0.95, 0.68)} />
      <polygon points="100,142 104,68 114,68 118,142" fill="#EDE6DA" opacity={op(thumb, 0.94, 0.68)} />
      <rect x="102" y="88" width="14" height="12" fill="#C94F42" opacity={op(thumb, 0.92, 0.65)} />
      <rect x="101" y="114" width="16" height="12" fill="#C94F42" opacity={op(thumb, 0.92, 0.65)} />
      <circle cx="109" cy="63" r="5.5" fill="#FBE3A4" opacity={op(thumb, 0.95, 0.72)} />
    </>
  );
}

function renderSailboat(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#1D354C" />}
      <circle cx="72" cy="76" r="24" fill="#EFA86B" opacity={op(thumb, 0.55, 0.36)} />
      <polygon points="102,46 102,124 64,124" fill="#F4EFE6" opacity={op(thumb, 0.94, 0.68)} />
      <polygon points="107,58 107,124 136,124" fill="#D4DEE8" opacity={op(thumb, 0.88, 0.6)} />
      <path d="M56 130 H142 L130 142 H70 Z" fill="#9E5A3C" opacity={op(thumb, 0.94, 0.68)} />
      <path d="M36 150 H148" stroke="#8FB8D4" strokeWidth="2" strokeLinecap="round" opacity={op(thumb, 0.65, 0.42)} />
    </>
  );
}

function renderCompass(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#1C2833" />}
      <g stroke="#D9B478" fill="none" opacity={op(thumb, 0.92, 0.66)}>
        <circle cx="100" cy="100" r="44" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="36" strokeWidth="0.9" strokeDasharray="3 3" />
      </g>
      <g fill="#D9B478" opacity={op(thumb, 0.94, 0.68)}>
        <polygon points="100,48 107,93 100,100 93,93" />
        <polygon points="100,152 107,107 100,100 93,107" opacity="0.55" />
        <polygon points="152,100 107,93 100,100 107,107" />
        <polygon points="48,100 93,93 100,100 93,107" opacity="0.55" />
      </g>
    </>
  );
}

function renderConstellation(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#1A1D36" />}
      <ellipse cx="100" cy="100" rx="48" ry="20" transform="rotate(-28 100 100)" fill="none" stroke="#C9B37E" strokeWidth="1.3" opacity={op(thumb, 0.7, 0.48)} />
      <ellipse cx="100" cy="100" rx="48" ry="20" transform="rotate(34 100 100)" fill="none" stroke="#C9B37E" strokeWidth="1.3" opacity={op(thumb, 0.7, 0.48)} />
      <path d="M58 76 L86 92 L114 82 L132 114 L96 128 L86 92" fill="none" stroke="#E8DFCA" strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity={op(thumb, 0.85, 0.58)} />
      <g fill="#F6E7C1" opacity={op(thumb, 0.95, 0.72)}>
        <circle cx="58" cy="76" r="3" />
        <circle cx="86" cy="92" r="3.6" />
        <circle cx="114" cy="82" r="3" />
        <circle cx="132" cy="114" r="2.8" />
        <circle cx="96" cy="128" r="3.2" />
      </g>
    </>
  );
}

function renderCathedral(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#28222B" />}
      <g fill="none" stroke="#D8C3A5" strokeWidth="1.8" opacity={op(thumb, 0.92, 0.65)}>
        <path d="M56 160 V102 Q56 56 100 40 Q144 56 144 102 V160" />
        <path d="M72 160 V106 Q72 72 100 58 Q128 72 128 106 V160" />
        <circle cx="100" cy="92" r="14" />
        <line x1="100" y1="78" x2="100" y2="106" />
        <line x1="86" y1="92" x2="114" y2="92" />
      </g>
    </>
  );
}

function renderHourglass(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2B231D" />}
      <g stroke="#D9AE73" fill="none" strokeWidth="2.2" strokeLinecap="round" opacity={op(thumb, 0.94, 0.66)}>
        <line x1="70" y1="48" x2="130" y2="48" />
        <line x1="70" y1="148" x2="130" y2="148" />
        <path d="M76 48 C76 80 100 92 100 98 C100 104 76 116 76 148" />
        <path d="M124 48 C124 80 100 92 100 98 C100 104 124 116 124 148" />
      </g>
      <path d="M84 70 H116 L100 92 Z" fill="#E8C284" opacity={op(thumb, 0.85, 0.56)} />
      <path d="M80 146 Q100 122 120 146 Z" fill="#E8C284" opacity={op(thumb, 0.9, 0.6)} />
      <line x1="100" y1="96" x2="100" y2="130" stroke="#E8C284" strokeWidth="1.6" strokeDasharray="2 3" />
    </>
  );
}

function renderFeather(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#232533" />}
      <path d="M62 148 C84 120 108 86 134 44" stroke="#E8DCCB" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.95, 0.7)} />
      <path d="M134 44 C106 54 84 82 78 118 C106 112 128 84 134 44 Z" fill="#D5B895" opacity={op(thumb, 0.9, 0.62)} />
      <circle cx="56" cy="150" r="2.5" fill="#E8B97A" opacity={op(thumb, 0.9, 0.62)} />
      <circle cx="48" cy="142" r="1.6" fill="#E8B97A" opacity={op(thumb, 0.75, 0.5)} />
    </>
  );
}

function renderChess(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#222024" />}
      <g fill="#D8C3A5" opacity={op(thumb, 0.94, 0.66)}>
        <rect x="74" y="138" width="52" height="8" rx="3" />
        <path d="M80 136 L88 86 H112 L120 136 Z" />
        <rect x="83" y="78" width="34" height="6" rx="2" />
        <path d="M86 76 L80 60 L94 68 L100 56 L106 68 L120 60 L114 76 Z" />
        <line x1="100" y1="42" x2="100" y2="54" stroke="#D8C3A5" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="94" y1="47" x2="106" y2="47" stroke="#D8C3A5" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </>
  );
}

function renderGramophone(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#33211C" />}
      <path d="M114 118 C114 98 94 84 68 62 L54 96 C82 102 102 108 106 122 Z" fill="#DFA862" opacity={op(thumb, 0.94, 0.66)} />
      <ellipse cx="61" cy="79" rx="10" ry="20" transform="rotate(22 61 79)" fill="#A87438" opacity={op(thumb, 0.92, 0.64)} />
      <rect x="80" y="126" width="52" height="20" rx="4" fill="#8C5338" opacity={op(thumb, 0.94, 0.68)} />
      <text x="116" y="66" fill="#F4D39B" fontSize="18" opacity={op(thumb, 0.85, 0.56)}>♪</text>
      <text x="134" y="84" fill="#F4D39B" fontSize="15" opacity={op(thumb, 0.75, 0.48)}>♫</text>
    </>
  );
}

export const ATELIER_CLASSIC_SCENES: Record<AtelierClassicSceneId, (thumb: boolean) => React.ReactElement> = {
  eclipse: renderEclipse,
  lighthouse: renderLighthouse,
  sailboat: renderSailboat,
  compass: renderCompass,
  constellation: renderConstellation,
  cathedral: renderCathedral,
  hourglass: renderHourglass,
  feather: renderFeather,
  chess: renderChess,
  gramophone: renderGramophone,
};

export function isAtelierClassicScene(id: CardPatternId): id is AtelierClassicSceneId {
  return id in ATELIER_CLASSIC_SCENES;
}

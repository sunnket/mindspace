'use client';

import React from 'react';
import type { AtelierNatureSceneId, CardPatternId } from '@/lib/cardPatterns';

const op = (thumb: boolean, t: number, c: number): number => (thumb ? t : c);

function wrapSvg(children: React.ReactNode): React.ReactElement {
  return (
    <svg viewBox="0 0 160 160" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {children}
    </svg>
  );
}

function renderFuji(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#232B3E" />}
      <circle cx="108" cy="58" r="24" fill="#D6493E" opacity={op(thumb, 0.9, 0.58)} />
      <path d="M12 160 L76 74 L96 74 L158 160 Z" fill="#3B4B6B" opacity={op(thumb, 0.95, 0.68)} />
      <path d="M76 74 L96 74 L112 96 L101 92 L92 100 L84 91 L74 99 L63 92 Z" fill="#F4EFE6" opacity={op(thumb, 0.95, 0.75)} />
      <path d="M24 134 H104 M72 146 H148" stroke="#E8DFD1" strokeWidth="2.5" strokeLinecap="round" opacity={op(thumb, 0.45, 0.3)} />
    </>
  );
}

function renderSakura(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#3A1F2D" />}
      <path d="M160 140 C124 126 98 104 62 72 M112 114 C104 90 98 76 88 56" stroke="#6E474B" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.9, 0.62)} />
      <g fill="#F4A8B8" opacity={op(thumb, 0.94, 0.68)}>
        <circle cx="62" cy="70" r="13" />
        <circle cx="88" cy="54" r="11" />
        <circle cx="118" cy="96" r="14" />
        <circle cx="94" cy="122" r="9" />
      </g>
      <g fill="#FDE2E8" opacity={op(thumb, 0.92, 0.65)}>
        <circle cx="62" cy="70" r="4.5" />
        <circle cx="88" cy="54" r="3.8" />
        <circle cx="118" cy="96" r="5" />
        <ellipse cx="44" cy="110" rx="4.5" ry="2.4" transform="rotate(-28 44 110)" />
        <ellipse cx="72" cy="138" rx="4" ry="2.2" transform="rotate(20 72 138)" />
      </g>
    </>
  );
}

function renderWave(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#132942" />}
      <circle cx="122" cy="44" r="11" fill="#F2D7A0" opacity={op(thumb, 0.85, 0.5)} />
      <path d="M0 160 V116 C36 112 58 82 94 74 C122 68 138 86 120 100 C102 112 88 96 100 88 C78 90 66 118 96 132 C122 144 146 132 160 124 V160 Z" fill="#255C8A" opacity={op(thumb, 0.95, 0.68)} />
      <path d="M88 74 C112 64 138 76 128 96 M58 100 C74 84 96 80 112 84" stroke="#F5EFE6" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.92, 0.68)} />
      <circle cx="136" cy="70" r="2.6" fill="#F5EFE6" opacity={op(thumb, 0.9, 0.6)} />
      <circle cx="144" cy="82" r="2" fill="#F5EFE6" opacity={op(thumb, 0.85, 0.55)} />
    </>
  );
}

function renderAurora(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#0F1F2E" />}
      <path d="M18 108 C52 52 96 96 144 38" stroke="#48D1A0" strokeWidth="14" strokeLinecap="round" fill="none" opacity={op(thumb, 0.72, 0.48)} />
      <path d="M36 120 C72 68 112 108 154 56" stroke="#8C6FF0" strokeWidth="10" strokeLinecap="round" fill="none" opacity={op(thumb, 0.68, 0.45)} />
      <polygon points="0,160 48,112 94,160" fill="#1D354A" opacity={op(thumb, 0.95, 0.68)} />
      <polygon points="56,160 114,98 160,160" fill="#132536" opacity={op(thumb, 0.96, 0.72)} />
      <circle cx="44" cy="44" r="1.8" fill="#E8F8F2" opacity={0.8} />
    </>
  );
}

function renderKoi(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#13333A" />}
      <circle cx="96" cy="96" r="46" fill="none" stroke="#6AC1C8" strokeWidth="1.2" opacity={op(thumb, 0.45, 0.32)} />
      <circle cx="96" cy="96" r="30" fill="none" stroke="#6AC1C8" strokeWidth="1" opacity={op(thumb, 0.35, 0.25)} />
      <path d="M62 72 C84 58 114 70 122 98 C126 114 118 134 136 146 C116 144 106 130 102 116 C82 110 64 92 62 72 Z" fill="#E86F4B" opacity={op(thumb, 0.94, 0.68)} />
      <path d="M78 76 C90 74 98 84 94 94 C84 94 76 86 78 76 Z" fill="#FAF3E8" opacity={op(thumb, 0.9, 0.64)} />
    </>
  );
}

function renderTorii(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2A1F2D" />}
      <circle cx="100" cy="84" r="34" fill="#F2B872" opacity={op(thumb, 0.38, 0.25)} />
      <g fill="#D84A3A" opacity={op(thumb, 0.95, 0.7)}>
        <path d="M46 62 Q100 72 154 62 L150 70 Q100 78 50 70 Z" />
        <rect x="56" y="78" width="88" height="6" rx="2" />
        <rect x="68" y="68" width="7.5" height="74" />
        <rect x="124" y="68" width="7.5" height="74" />
      </g>
      <path d="M54 146 H146 M68 153 H132" stroke="#F2B872" strokeWidth="2" strokeLinecap="round" opacity={op(thumb, 0.7, 0.45)} />
    </>
  );
}

function renderBonsai(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#262922" />}
      <circle cx="104" cy="84" r="36" fill="#E2B96F" opacity={op(thumb, 0.42, 0.28)} />
      <path d="M96 138 C86 118 106 102 92 80 M95 104 L74 92 M95 92 L118 84" stroke="#5A4032" strokeWidth="4.2" fill="none" strokeLinecap="round" opacity={op(thumb, 0.95, 0.7)} />
      <ellipse cx="90" cy="72" rx="26" ry="12" fill="#4E7D5B" opacity={op(thumb, 0.95, 0.68)} />
      <ellipse cx="68" cy="90" rx="18" ry="8.5" fill="#3D6649" opacity={op(thumb, 0.95, 0.68)} />
      <ellipse cx="120" cy="82" rx="20" ry="9" fill="#5D916B" opacity={op(thumb, 0.92, 0.65)} />
      <path d="M68 138 H124 L118 150 H74 Z" fill="#8C6E5D" opacity={op(thumb, 0.94, 0.68)} />
    </>
  );
}

function renderDesert(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#4A271B" />}
      <circle cx="116" cy="54" r="15" fill="#F6C97B" opacity={op(thumb, 0.9, 0.58)} />
      <circle cx="92" cy="40" r="6" fill="#FBE5B6" opacity={op(thumb, 0.7, 0.45)} />
      <path d="M0 124 Q58 88 112 114 T160 102 V160 H0 Z" fill="#C46D3B" opacity={op(thumb, 0.92, 0.64)} />
      <path d="M20 160 Q88 104 160 128 V160 Z" fill="#E39758" opacity={op(thumb, 0.94, 0.68)} />
    </>
  );
}

function renderLotus(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2A1D33" />}
      <path d="M100 62 C88 84 88 112 100 132 C112 112 112 84 100 62 Z" fill="#F09CB0" opacity={op(thumb, 0.95, 0.68)} />
      <path d="M100 132 C76 122 66 96 74 74 C90 86 96 108 100 132 Z" fill="#D97591" opacity={op(thumb, 0.9, 0.62)} />
      <path d="M100 132 C124 122 134 96 126 74 C110 86 104 108 100 132 Z" fill="#D97591" opacity={op(thumb, 0.9, 0.62)} />
      <path d="M100 132 C68 134 50 116 48 96 C68 102 86 116 100 132 Z" fill="#B85674" opacity={op(thumb, 0.85, 0.56)} />
      <path d="M100 132 C132 134 150 116 152 96 C132 102 114 116 100 132 Z" fill="#B85674" opacity={op(thumb, 0.85, 0.56)} />
      <path d="M58 142 H142" stroke="#F6C8D4" strokeWidth="2" strokeLinecap="round" opacity={op(thumb, 0.65, 0.42)} />
    </>
  );
}

function renderMonstera(thumb: boolean): React.ReactElement {
  return wrapSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#173229" />}
      <path d="M142 156 C82 152 54 112 66 56 C116 52 152 94 142 156 Z" fill="#3B8F6E" opacity={op(thumb, 0.94, 0.66)} />
      <path d="M68 58 L138 152 M86 84 L64 88 M102 106 L74 114 M112 96 L128 74 M124 120 L142 102" stroke="#173229" strokeWidth="4.2" strokeLinecap="round" opacity={op(thumb, 0.88, 0.6)} />
    </>
  );
}

export const ATELIER_NATURE_SCENES: Record<AtelierNatureSceneId, (thumb: boolean) => React.ReactElement> = {
  fuji: renderFuji,
  sakura: renderSakura,
  wave: renderWave,
  aurora: renderAurora,
  koi: renderKoi,
  torii: renderTorii,
  bonsai: renderBonsai,
  desert: renderDesert,
  lotus: renderLotus,
  monstera: renderMonstera,
};

export function isAtelierNatureScene(id: CardPatternId): id is AtelierNatureSceneId {
  return id in ATELIER_NATURE_SCENES;
}

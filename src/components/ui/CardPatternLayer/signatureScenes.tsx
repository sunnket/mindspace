'use client';

import React from 'react';
import type { CardPatternId, SignatureSceneId } from '@/lib/cardPatterns';

const opacityFor = (thumb: boolean, thumbVal: number, cardVal: number): number =>
  thumb ? thumbVal : cardVal;

function sceneSvg(children: React.ReactNode): React.ReactElement {
  return (
    <svg
      viewBox="0 0 160 160"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function renderAmour(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#5B2333" />}
      <path
        d="M92 142 C60 118 38 98 38 74 C38 58 50 46 65 46 C76 46 86 53 92 63 C98 53 108 46 119 46 C134 46 146 58 146 74 C146 98 124 118 92 142 Z"
        fill="#E07A8B"
        opacity={opacityFor(thumb, 0.92, 0.62)}
      />
      <path
        d="M104 152 C80 134 64 119 64 101 C64 89 73 80 84 80 C92 80 99 85 104 92 C109 85 116 80 124 80 C135 80 144 89 144 101 C144 119 128 134 104 152 Z"
        fill="none"
        stroke="#F6C8CF"
        strokeWidth="1.6"
        opacity={opacityFor(thumb, 0.8, 0.5)}
      />
      <circle cx="66" cy="64" r="5" fill="#F9DDE2" opacity={opacityFor(thumb, 0.55, 0.35)} />
    </>
  );
}

function renderCrescent(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#1E2A44" />}
      <path
        d="M82.7 48.6 A42 42 0 1 0 104.4 129.5 A44 44 0 0 1 82.7 48.6 Z"
        fill="#E9C98B"
        opacity={opacityFor(thumb, 0.92, 0.6)}
      />
      <path
        d="M124 66 L126 72 L132 74 L126 76 L124 82 L122 76 L116 74 L122 72 Z"
        fill="#F3E3BC"
        opacity={opacityFor(thumb, 0.9, 0.55)}
      />
      <circle cx="138" cy="104" r="1.6" fill="#F3E3BC" opacity={0.7} />
      <circle cx="116" cy="40" r="1.2" fill="#F3E3BC" opacity={0.6} />
    </>
  );
}

function renderDeco(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#16332D" />}
      <path
        d="M76 160 A24 24 0 0 1 124 160 Z"
        fill="#D4AF6A"
        opacity={opacityFor(thumb, 0.5, 0.3)}
      />
      <g fill="none" stroke="#D4AF6A" strokeLinecap="round" opacity={opacityFor(thumb, 0.95, 0.7)}>
        <path d="M40 160 A60 60 0 0 1 160 160" strokeWidth="1.6" />
        <path d="M58 160 A42 42 0 0 1 142 160" strokeWidth="1.3" />
        <path d="M76 160 A24 24 0 0 1 124 160" strokeWidth="1.1" />
        <path
          d="M100 136 L100 100 M88 139.2 L70 108 M112 139.2 L130 108 M79.2 148 L48 130 M120.8 148 L152 130"
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />
      </g>
      <path
        d="M100 86 L104 92 L100 98 L96 92 Z"
        fill="#D4AF6A"
        opacity={opacityFor(thumb, 0.9, 0.6)}
      />
    </>
  );
}

function renderRosa(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#3B1E2A" />}
      <path
        d="M96 160 C94 136 98 118 100 100"
        stroke="#6E9C7A"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        opacity={opacityFor(thumb, 0.9, 0.6)}
      />
      <path
        d="M97 132 C84 128 76 118 74 108 C86 108 95 118 97 132 Z"
        fill="#6E9C7A"
        opacity={opacityFor(thumb, 0.85, 0.55)}
      />
      <path
        d="M99 118 C110 112 120 112 126 116 C118 124 108 124 99 118 Z"
        fill="#5C8A69"
        opacity={opacityFor(thumb, 0.85, 0.55)}
      />
      <path
        d="M100 100 C82 98 76 82 82 68 C88 56 112 56 118 68 C124 82 118 98 100 100 Z"
        fill="#C2556A"
        opacity={opacityFor(thumb, 0.92, 0.62)}
      />
      <path
        d="M100 92 C90 90 88 80 92 74 C96 68 106 68 109 75 C112 82 108 90 100 92 Z"
        fill="#8F3348"
        opacity={opacityFor(thumb, 0.9, 0.6)}
      />
      <path
        d="M94 74 C98 66 106 66 108 72"
        stroke="#F0B9C3"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
        opacity={opacityFor(thumb, 0.8, 0.5)}
      />
    </>
  );
}

function renderCrane(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2C3542" />}
      <polygon points="36,92 92,104 80,124" fill="#C9D3DD" opacity={opacityFor(thumb, 0.9, 0.55)} />
      <polygon points="92,104 104,58 112,112" fill="#B7C4D1" opacity={opacityFor(thumb, 0.9, 0.55)} />
      <polygon points="92,104 150,56 112,112" fill="#E8EDF2" opacity={opacityFor(thumb, 0.95, 0.62)} />
      <polygon
        points="80,124 92,104 112,112 100,136"
        fill="#9FB0C0"
        opacity={opacityFor(thumb, 0.9, 0.55)}
      />
      <polygon points="150,56 158,62 146,62" fill="#E8EDF2" opacity={opacityFor(thumb, 0.95, 0.62)} />
    </>
  );
}

function renderSaturn(thumb: boolean): React.ReactElement {
  return sceneSvg(
    <>
      {thumb && <rect width="160" height="160" fill="#2D2446" />}
      <path
        d="M40 96 A56 13 0 0 1 152 96"
        transform="rotate(-18 96 96)"
        fill="none"
        stroke="#EBD3B2"
        strokeWidth="2.4"
        opacity={opacityFor(thumb, 0.6, 0.4)}
      />
      <circle cx="96" cy="96" r="30" fill="#D9A273" opacity={opacityFor(thumb, 0.92, 0.6)} />
      <path d="M68 90 Q96 84 124 92" stroke="#B57E54" strokeWidth="3" fill="none" opacity={0.45} />
      <path
        d="M40 96 A56 13 0 0 0 152 96"
        transform="rotate(-18 96 96)"
        fill="none"
        stroke="#EBD3B2"
        strokeWidth="2.4"
        opacity={opacityFor(thumb, 0.9, 0.6)}
      />
      <circle cx="40" cy="48" r="1.6" fill="#EBD3B2" opacity={0.7} />
      <circle cx="140" cy="40" r="1.2" fill="#EBD3B2" opacity={0.7} />
    </>
  );
}

export const SIGNATURE_SCENES: Record<SignatureSceneId, (thumb: boolean) => React.ReactElement> = {
  amour: renderAmour,
  crescent: renderCrescent,
  deco: renderDeco,
  rosa: renderRosa,
  crane: renderCrane,
  saturn: renderSaturn,
};

export function isSignatureScene(id: CardPatternId): id is SignatureSceneId {
  return id in SIGNATURE_SCENES;
}

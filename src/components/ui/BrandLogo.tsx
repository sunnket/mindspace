import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Canvabrains "Synapse Orbit" mark — an open C arc terminating in a linked
 * neural synapse node. Uses `currentColor` so callers control the ink token
 * (defaulting to `var(--accent)` where placed in brand badges).
 */
export default function BrandLogo({ size = 26, className }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M22.8 9.6A9.5 9.5 0 1 0 22.8 22.4"
        stroke="currentColor"
        strokeWidth="2.35"
        strokeLinecap="round"
      />
      <circle cx="23.2" cy="9.4" r="2.35" fill="currentColor" />
      <circle cx="17.5" cy="16" r="2.15" fill="currentColor" fillOpacity="0.9" />
      <line
        x1="21.7"
        y1="11.1"
        x2="18.8"
        y2="14.4"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
    </svg>
  );
}

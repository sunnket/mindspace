import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0F0F12',
          borderRadius: 40,
        }}
      >
        <svg width="118" height="118" viewBox="0 0 32 32" fill="none">
          <path
            d="M 22.8 9.6 A 9.5 9.5 0 1 0 22.8 22.4"
            fill="none"
            stroke="#D89A6E"
            strokeWidth="2.55"
            strokeLinecap="round"
          />
          <circle cx="23.2" cy="9.4" r="2.45" fill="#D89A6E" />
          <circle cx="17.5" cy="16" r="2.25" fill="#D89A6E" fillOpacity={0.92} />
          <line
            x1="21.7"
            y1="11.1"
            x2="18.8"
            y2="14.4"
            stroke="#D89A6E"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeOpacity={0.78}
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}

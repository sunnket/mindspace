'use client';

import React, { useId } from 'react';
import type { KnowledgeTickerData } from '@/lib/knowledgeCards';
import styles from './KnowledgeCardBlock.module.css';

interface TickerCardBodyProps {
  data: KnowledgeTickerData;
}

function formatPrice(value: number, currency: string): string {
  const digits = value >= 100 ? 2 : value >= 1 ? 3 : 5;
  return `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: digits })} ${currency}`;
}

function buildSparklinePoints(values: number[], width: number, height: number): { line: string; area: string } {
  const pts = values.length >= 2 ? values : [values[0] ?? 1, values[0] ?? 1];
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const padY = 6;

  const coords = pts.map((v, idx) => {
    const x = (idx / (pts.length - 1)) * width;
    const y = height - padY - ((v - min) / span) * (height - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const line = `M ${coords.join(' L ')}`;
  const area = `${line} L ${width},${height} L 0,${height} Z`;
  return { line, area };
}

export default function TickerCardBody({ data }: TickerCardBodyProps) {
  const gradId = useId();
  const delta = data.change24h;
  const isUp = delta === undefined || delta >= 0;
  const strokeColor = isUp ? '#16a34a' : '#ef4444';
  const { line, area } = buildSparklinePoints(data.history, 240, 52);

  return (
    <>
      <div className={styles.tickerHeader}>
        <div>
          <div className={styles.metaRow}>
            <span className={`${styles.pill} ${styles.pillAccent}`}>{data.category.toUpperCase()}</span>
            <strong>{data.symbol}</strong>
          </div>
          <div className={styles.tickerPrice}>{formatPrice(data.price, data.currency)}</div>
        </div>
        {typeof delta === 'number' && (
          <span className={`${styles.pill} ${isUp ? styles.deltaUp : styles.deltaDown}`}>
            {isUp ? '+' : ''}
            {delta.toFixed(2)}%
          </span>
        )}
      </div>

      <svg className={styles.sparkline} viewBox="0 0 240 52" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className={styles.tickerFoot}>
        <span>{data.name}</span>
        <span>Updated {data.updatedAt}</span>
      </div>
    </>
  );
}

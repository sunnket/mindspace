'use client';

import React from 'react';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import { ensureReadableInk, readableInk } from '@/lib/canvasTheme';
import { getCardTintMeta, normalizePatternId, normalizeTintId } from '@/lib/cardPatterns';
import { STICKY_DEFAULT_COLOR } from '@/lib/utils';
import { gistOf } from '@/lib/semanticZoom';
import type { PreviewBlockProps } from './types';
import styles from './ContinueCanvasPreview.module.css';

function extractTodoLines(style?: Record<string, unknown>): string {
  const items = style?.todoItems;
  if (!Array.isArray(items)) return '';
  return items
    .slice(0, 6)
    .map((item) => {
      if (!item || typeof item !== 'object') return '';
      const rec = item as { done?: boolean; text?: string };
      return `${rec.done ? '☑' : '☐'} ${rec.text ?? ''}`;
    })
    .filter(Boolean)
    .join('\n');
}

function resolveCardText(
  content: string,
  style: Record<string, unknown> | undefined,
  obj: PreviewBlockProps['obj']
): string {
  if (style?.isTodo) {
    const title = typeof style.todoTitle === 'string' && style.todoTitle.trim() ? `${style.todoTitle.trim()}\n` : '';
    return `${title}${extractTodoLines(style)}`.trim();
  }
  if (content.trim()) return content;
  return gistOf(obj, 120).text;
}

export default React.memo(function PreviewBlock({
  obj,
  isDarkBoard,
  boardPaperHex,
}: PreviewBlockProps) {
  if (obj.style?.isMinimized) return null;

  const basePos: React.CSSProperties = {
    left: obj.x,
    top: obj.y,
    width: obj.width,
    height: obj.height,
    zIndex: obj.zIndex,
    transform: obj.rotation ? `rotate(${obj.rotation}deg)` : undefined,
  };

  if (obj.type === 'arrow') {
    const sx = (obj.style?.startX as number) ?? 0;
    const sy = (obj.style?.startY as number) ?? 0;
    const ex = (obj.style?.endX as number) ?? obj.width;
    const ey = (obj.style?.endY as number) ?? obj.height;
    const color = (obj.style?.color as string) || 'var(--accent)';
    return (
      <svg
        className={styles.connectionsSvg}
        style={{ left: obj.x, top: obj.y, zIndex: obj.zIndex }}
        width="1"
        height="1"
        aria-hidden="true"
      >
        <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (obj.type === 'frame') {
    const frameColor = (obj.style?.frameColor as string) || '#D89A6E';
    return (
      <div
        className={styles.blockFrame}
        style={{
          ...basePos,
          borderColor: frameColor,
          backgroundColor: `${frameColor}14`,
        }}
      >
        {obj.content && (
          <span className={styles.frameTitle} style={{ color: frameColor }}>
            {obj.content}
          </span>
        )}
      </div>
    );
  }

  if (obj.type === 'image') {
    return (
      <div className={styles.blockImageWrap} style={basePos}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={obj.content} alt="" className={styles.blockImage} loading="lazy" decoding="async" />
      </div>
    );
  }

  if (obj.type === 'pin') {
    const color = (obj.style?.pinColor as string) || '#D85A4A';
    return <div className={styles.blockPin} style={{ ...basePos, backgroundColor: color }} />;
  }

  if (obj.type === 'shape') {
    const fill = (obj.style?.color as string) || (isDarkBoard ? '#2A2724' : '#EFE7DC');
    const border = (obj.style?.borderColor as string) || 'rgba(216,154,110,0.45)';
    const shapeType = (obj.style?.shapeType as string) || 'square';
    const borderRadius =
      shapeType === 'oval' || shapeType === 'circle'
        ? '50%'
        : shapeType === 'pill'
          ? '9999px'
          : '10px';
    return (
      <div
        className={styles.blockShape}
        style={{
          ...basePos,
          backgroundColor: fill,
          border: `1.5px solid ${border}`,
          borderRadius,
          color: /^#/.test(fill) ? readableInk(fill) : isDarkBoard ? '#F4EFE8' : '#2D2A26',
          fontSize: 13,
        }}
      >
        {obj.content}
      </div>
    );
  }

  if (obj.type === 'sticky') {
    const stickyBg = (obj.style?.color as string) || STICKY_DEFAULT_COLOR;
    const pattern = normalizePatternId(obj.style?.cardPattern);
    const tint = normalizeTintId(obj.style?.cardTint);
    const tintMeta = getCardTintMeta(tint);
    const effectiveBg =
      tint !== 'theme' ? (isDarkBoard ? tintMeta.darkHex : tintMeta.lightHex) : stickyBg;
    const ink = /^#/.test(effectiveBg)
      ? ensureReadableInk(obj.style?.textColor as string | undefined, effectiveBg)
      : readableInk(STICKY_DEFAULT_COLOR);

    return (
      <div
        className={styles.blockSticky}
        style={{
          ...basePos,
          backgroundColor: stickyBg,
          color: ink,
          fontSize: (obj.style?.fontSize as number) || 14,
        }}
      >
        <CardPatternLayer pattern={pattern} tint={tint} variant="note" />
        <div className={styles.blockContent}>{obj.content || ''}</div>
      </div>
    );
  }

  if (obj.type === 'text' || obj.type === 'heading') {
    const isHeading = obj.type === 'heading';
    const ink = ensureReadableInk(obj.style?.textColor as string | undefined, boardPaperHex);
    return (
      <div
        className={styles.blockText}
        style={{
          ...basePos,
          color: ink,
          fontSize: (obj.style?.fontSize as number) || (isHeading ? 30 : 15),
          fontWeight: isHeading ? 700 : ((obj.style?.fontWeight as number) || 400),
        }}
      >
        {obj.content || ''}
      </div>
    );
  }

  // Card and functional blocks
  const pattern = normalizePatternId(obj.style?.cardPattern);
  const tint = normalizeTintId(obj.style?.cardTint);
  const tintMeta = getCardTintMeta(tint);
  const cardBg =
    tint !== 'theme'
      ? isDarkBoard
        ? tintMeta.darkHex
        : tintMeta.lightHex
      : isDarkBoard
        ? '#1C1B19'
        : '#FFFFFF';
  const cardInk = /^#/.test(cardBg)
    ? ensureReadableInk(obj.style?.textColor as string | undefined, cardBg)
    : isDarkBoard
      ? '#F4EFE8'
      : '#2D2A26';
  const displayText = resolveCardText(obj.content || '', obj.style, obj);

  return (
    <div
      className={styles.blockCard}
      style={{
        ...basePos,
        backgroundColor: cardBg,
        color: cardInk,
        fontSize: (obj.style?.fontSize as number) || 14,
      }}
    >
      <CardPatternLayer pattern={pattern} tint={tint} variant="note" />
      <div className={styles.blockContent}>{displayText}</div>
    </div>
  );
});

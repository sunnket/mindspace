'use client';

import React from 'react';
import BlockErrorBoundary from '@/components/canvas/BlockErrorBoundary';
import RichText from '@/components/canvas/RichText';
import InkText from '@/components/canvas/InkText';
import AnimatedText from '@/components/canvas/AnimatedText';
import TextPathBlock from '@/components/canvas/TextPathBlock';
import ShapePreview from '@/components/canvas/ShapePreview';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import { ensureReadableInk, readableInk } from '@/lib/canvasTheme';
import { getCardTintMeta, normalizePatternId, normalizeTintId } from '@/lib/cardPatterns';
import { imageShapeStyle, type ImageShape } from '@/lib/imageShapes';
import { adjustToFilter, type ImageAdjust } from '@/lib/image/pixels';
import { frameColorOf } from '@/lib/frames';
import { INK_FONT } from '@/lib/typingInk';
import PreviewCardContent from './PreviewCardContent';
import type { PreviewBlockProps } from './types';
import styles from './ContinueCanvasPreview.module.css';

const DEFAULT_STICKY_COLOR = '#FDF07A';

function computeStickyTilt(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 31) - 15) / 10;
}

function renderArrow(obj: PreviewBlockProps['obj']): React.ReactElement {
  const s = obj.style || {};
  const sx = (s.startX as number) ?? 0;
  const sy = (s.startY as number) ?? 0;
  const ex = (s.endX as number) ?? obj.width;
  const ey = (s.endY as number) ?? obj.height;
  const color = (s.color as string) || 'var(--accent)';
  const strokeWidth = (s.strokeWidth as number) || 2.2;
  const dash = s.dashStyle === 'dashed' ? '8,6' : s.dashStyle === 'dotted' ? '2,4' : undefined;
  const d =
    s.bendX !== undefined && s.bendY !== undefined
      ? `M ${sx} ${sy} Q ${s.bendX as number} ${s.bendY as number} ${ex} ${ey}`
      : `M ${sx} ${sy} L ${ex} ${ey}`;
  const markerId = `prev-arr-${obj.id}`;

  return (
    <svg
      className={styles.connectionsSvg}
      style={{ left: obj.x, top: obj.y, zIndex: obj.zIndex }}
      width="1"
      height="1"
      aria-hidden="true"
    >
      <defs>
        <marker id={markerId} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,1 L8,4 L0,7 Z" fill={color} />
        </marker>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dash}
        strokeLinecap="round"
        markerEnd={s.pointerType === 'none' ? undefined : `url(#${markerId})`}
      />
    </svg>
  );
}

function renderSticky(obj: PreviewBlockProps['obj'], isDarkBoard: boolean): React.ReactElement {
  const stickyBg = (obj.style?.color as string) || DEFAULT_STICKY_COLOR;
  const pattern = normalizePatternId(obj.style?.cardPattern);
  const tint = normalizeTintId(obj.style?.cardTint);
  const tintMeta = getCardTintMeta(tint);
  const effectiveBg =
    tint !== 'theme' ? (isDarkBoard ? tintMeta.darkHex : tintMeta.lightHex) : stickyBg;
  const ink = /^#/.test(effectiveBg)
    ? ensureReadableInk(obj.style?.textColor as string | undefined, effectiveBg)
    : readableInk(DEFAULT_STICKY_COLOR);

  return (
    <div
      className="sticky-note relative overflow-hidden w-full"
      style={{
        background: stickyBg,
        minHeight: obj.height,
        color: ink,
        ['--sticky-tilt' as string]: `${computeStickyTilt(obj.id)}deg`,
      }}
    >
      <CardPatternLayer pattern={pattern} tint={tint} variant="note" />
      <span className="sticky-curl" aria-hidden="true" />
      <div
        className="text-block-display select-none relative z-[1] whitespace-pre-wrap break-words"
        style={{
          fontFamily: (obj.style?.fontFamily as string) || "'Inter', sans-serif",
          fontSize: obj.style?.fontSize ? `${obj.style.fontSize}px` : '14px',
          padding: '12px',
          color: ink,
        }}
      >
        <AnimatedText content={obj.content || ''} anim={obj.style?.textAnim}>
          <RichText
            content={obj.content || ''}
            persistedCollapsed={obj.style?.toggleCollapsed as Record<string, boolean> | undefined}
          />
        </AnimatedText>
      </div>
    </div>
  );
}

function renderProse(obj: PreviewBlockProps['obj'], boardPaperHex: string): React.ReactElement {
  if (obj.type === 'text' && obj.style?.textPath) {
    return <TextPathBlock obj={obj} isSelected={false} isEditing={false} />;
  }
  const isHeading = obj.type === 'heading';
  const isInk = Boolean(obj.style?.inkType);
  const freeInk = ensureReadableInk(obj.style?.textColor as string | undefined, boardPaperHex);
  const fontFamily = isInk ? INK_FONT : (obj.style?.fontFamily as string) || "'Inter', sans-serif";
  const fontSize = obj.style?.fontSize ? `${obj.style.fontSize}px` : isHeading ? '2.2rem' : '15px';

  return (
    <div
      className="text-block-display select-none whitespace-pre-wrap break-words"
      style={{
        fontFamily,
        fontSize,
        fontWeight: (obj.style?.fontWeight as number | undefined) ?? (isHeading ? 500 : undefined),
        textAlign: (obj.style?.textAlign as React.CSSProperties['textAlign']) || undefined,
        lineHeight: isHeading ? 1.2 : 1.7,
        color: freeInk,
      }}
    >
      {isInk ? (
        <InkText content={obj.content || ''} rhythm={obj.style?.inkRhythm as number[] | undefined} />
      ) : (
        <AnimatedText content={obj.content || ''} anim={obj.style?.textAnim}>
          <RichText
            content={obj.content || ''}
            persistedCollapsed={obj.style?.toggleCollapsed as Record<string, boolean> | undefined}
          />
        </AnimatedText>
      )}
    </div>
  );
}

function renderBody(
  obj: PreviewBlockProps['obj'],
  isDarkBoard: boolean,
  boardPaperHex: string
): React.ReactElement {
  if (obj.type === 'frame') {
    const frameColor = frameColorOf(obj);
    return (
      <div
        className={styles.blockFrame}
        style={{ width: '100%', height: '100%', borderColor: frameColor, backgroundColor: `${frameColor}12` }}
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
    const shapeStyle = imageShapeStyle(obj.style?.imageShape as ImageShape | undefined);
    const filter = adjustToFilter(obj.style?.imageAdjust as ImageAdjust | undefined);
    return (
      <div className={styles.blockImageWrap} style={{ width: '100%', height: '100%', ...shapeStyle }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={obj.content} alt="" className={styles.blockImage} style={{ filter }} loading="lazy" decoding="async" />
      </div>
    );
  }

  if (obj.type === 'pin') {
    const pinColor = (obj.style?.pinColor as string) || '#D85A4A';
    return <div className={styles.blockPin} style={{ width: '100%', height: '100%', backgroundColor: pinColor }} />;
  }

  if (obj.type === 'shape') {
    const shapeType = (obj.style?.shapeType as string) || 'square';
    const fill = (obj.style?.color as string) || 'var(--bg-glass)';
    const stroke = (obj.style?.borderColor as string) || 'var(--accent-light)';
    const ink = /^#/.test(fill) ? readableInk(fill) : 'var(--text-primary)';
    const sx = Math.max(0.01, obj.width / 100);
    const sy = Math.max(0.01, obj.height / 100);
    return (
      <div className="relative w-full h-full flex items-center justify-center">
        <div
          className="absolute top-0 left-0"
          style={{ width: 100, height: 100, transformOrigin: '0 0', transform: `scale(${sx}, ${sy})` }}
        >
          <ShapePreview type={shapeType} size={100} fill={fill} stroke={stroke} />
        </div>
        {obj.content && (
          <div className="relative z-[1] px-3 text-center text-sm whitespace-pre-wrap break-words" style={{ color: ink }}>
            <RichText content={obj.content} />
          </div>
        )}
      </div>
    );
  }

  if (obj.type === 'sticky') return renderSticky(obj, isDarkBoard);
  if (obj.type === 'text' || obj.type === 'heading') return renderProse(obj, boardPaperHex);
  return <PreviewCardContent obj={obj} />;
}

export default React.memo(function PreviewBlock({
  obj,
  isDarkBoard,
  boardPaperHex,
}: PreviewBlockProps) {
  if (obj.style?.isMinimized) return null;
  if (obj.type === 'arrow') return renderArrow(obj);

  const autoHeight = obj.type === 'text' || obj.type === 'heading' || obj.type === 'sticky';

  return (
    <div
      style={{
        position: 'absolute',
        left: obj.x,
        top: obj.y,
        width: obj.width,
        height: autoHeight ? 'auto' : obj.height,
        minHeight: obj.height,
        zIndex: obj.type === 'frame' ? 0 : obj.zIndex,
        transform: obj.rotation ? `rotate(${obj.rotation}deg)` : undefined,
      }}
    >
      <BlockErrorBoundary x={0} y={0} width={obj.width} height={obj.height} label={obj.type}>
        {renderBody(obj, isDarkBoard, boardPaperHex)}
      </BlockErrorBoundary>
    </div>
  );
});

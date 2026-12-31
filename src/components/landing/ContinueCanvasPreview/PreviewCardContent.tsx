'use client';

import React, { useRef } from 'react';
import dynamic from 'next/dynamic';
import type { CanvasObjectData } from '@/lib/db';
import { normalizePatternId, normalizeTintId } from '@/lib/cardPatterns';
import CardPatternLayer from '@/components/ui/CardPatternLayer';
import RichText from '@/components/canvas/RichText';
import AnimatedText from '@/components/canvas/AnimatedText';
import BinderBlock from '@/components/canvas/BinderBlock';
import WhiteboardBlock from '@/components/canvas/WhiteboardBlock';
import VoiceNoteBlock from '@/components/canvas/VoiceNoteBlock';
import FileBlock from '@/components/canvas/FileBlock';
import MapBlock from '@/components/canvas/MapBlock';
import WeatherBlock from '@/components/canvas/WeatherBlock';
import QuoteBlock from '@/components/canvas/QuoteBlock';
import CalloutBlock from '@/components/canvas/CalloutBlock';
import EmbedBlock from '@/components/canvas/EmbedBlock';
import GitHubBlock from '@/components/canvas/GitHubBlock';
import TodoBlock from '@/components/canvas/TodoBlock';
import LinkPreviewBlock from '@/components/canvas/LinkPreviewBlock';
import RoadmapBlock from '@/components/canvas/RoadmapBlock';
import KnowledgeCardBlock from '@/components/canvas/KnowledgeCardBlock';
import {
  CountdownBlock,
  PollBlock,
  LiveMetricBlock,
  QuickDataBlock,
  FocusTimerBlock,
  DecisionBlock,
  ProgressBlock,
  ChartBlock,
  TimelineBlock,
  TableBlock,
} from '@/components/canvas/ExtensionBlocks';

const MermaidBlock = dynamic(() => import('@/components/canvas/MermaidBlock'), { ssr: false });
const CodeSandboxBlock = dynamic(() => import('@/components/canvas/CodeSandboxBlock'), { ssr: false });
const RepoExplorerBlock = dynamic(() => import('@/components/canvas/RepoExplorerBlock'), { ssr: false });

const noop = () => {};

function resolveStatelessFeatureCard(obj: CanvasObjectData): React.ReactElement | null {
  const s = obj.style;
  if (!s) return null;
  if (s.isBinder) return <BinderBlock obj={obj} />;
  if (s.isWhiteboard) return <WhiteboardBlock obj={obj} />;
  if (s.isVoiceNote) return <VoiceNoteBlock obj={obj} />;
  if (s.isFile) return <FileBlock obj={obj} />;
  if (s.isMap) return <MapBlock obj={obj} />;
  if (s.isWeather) return <WeatherBlock obj={obj} />;
  if (s.isMermaid) return <MermaidBlock obj={obj} isEditing={false} onBlur={noop} />;
  if (s.isCountdown) return <CountdownBlock obj={obj} />;
  if (s.isPoll) return <PollBlock obj={obj} />;
  if (s.isLiveMetric) return <LiveMetricBlock obj={obj} />;
  if (s.isChart) return <ChartBlock obj={obj} />;
  if (s.isQuickData) return <QuickDataBlock obj={obj} />;
  if (s.isRoadmap) return <RoadmapBlock obj={obj} />;
  if (s.isTable) return <TableBlock obj={obj} />;
  if (s.isTimeline) return <TimelineBlock obj={obj} />;
  if (s.isTimer) return <FocusTimerBlock obj={obj} />;
  if (s.isDecision) return <DecisionBlock obj={obj} />;
  if (s.isProgress) return <ProgressBlock obj={obj} />;
  if (s.isTodo) return <TodoBlock obj={obj} />;
  if (s.isRepo) return <RepoExplorerBlock obj={obj} />;
  if (s.isCode) return <CodeSandboxBlock obj={obj} />;
  if (s.isLinkPreview) return <LinkPreviewBlock obj={obj} />;
  if (s.isEmbed) return <EmbedBlock obj={obj} />;
  if (s.isGithub) return <GitHubBlock obj={obj} />;
  if (s.isKnowledgeCard) return <KnowledgeCardBlock obj={obj} />;
  return null;
}

export default function PreviewCardContent({ obj }: { obj: CanvasObjectData }) {
  const innerRef = useRef<HTMLDivElement>(null);

  if (obj.style?.isCheckpoint) {
    return (
      <div className="flex items-center gap-2.5 w-full h-full px-3 py-1.5 bg-[var(--bg-glass)] backdrop-blur-xl rounded-full border border-white/20 shadow-sm">
        <span className="text-[var(--accent)] flex items-center justify-center">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" />
            <line x1="16" y1="6" x2="16" y2="22" />
          </svg>
        </span>
        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
          {obj.content || 'Checkpoint'}
        </span>
      </div>
    );
  }

  if (obj.style?.isQuote) {
    return (
      <div className="w-full h-full">
        <QuoteBlock obj={obj} isEditing={false} onBlur={noop} innerRef={innerRef} />
      </div>
    );
  }

  if (obj.style?.isCallout) {
    return (
      <div className="w-full h-full">
        <CalloutBlock obj={obj} isEditing={false} onBlur={noop} innerRef={innerRef} />
      </div>
    );
  }

  const feature = resolveStatelessFeatureCard(obj);
  if (feature) {
    return <div className="w-full h-full">{feature}</div>;
  }

  const notePattern = normalizePatternId(obj.style?.cardPattern);
  const noteTint = normalizeTintId(obj.style?.cardTint);
  const fontFamily = (obj.style?.fontFamily as string) || "'Inter', sans-serif";
  const fontSize = obj.style?.fontSize ? `${obj.style.fontSize}px` : '14px';

  return (
    <div className="floating-card relative overflow-hidden w-full h-full" style={{ padding: '16px 18px' }}>
      <CardPatternLayer pattern={notePattern} tint={noteTint} variant="note" />
      <div
        className="text-block-display select-none relative z-[1] whitespace-pre-wrap break-words"
        style={{ fontFamily, fontSize }}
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

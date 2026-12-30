'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCanvasStore } from '@/store/canvasStore';
import { KNOWLEDGE_META, type KnowledgeCardData } from '@/lib/knowledgeCards';
import PaperCardBody from './PaperCardBody';
import BookCardBody from './BookCardBody';
import TickerCardBody from './TickerCardBody';
import PackageCardBody from './PackageCardBody';
import { getKnowledgeKind, type KnowledgeApiResponse, type KnowledgeCardBlockProps } from './types';
import styles from './KnowledgeCardBlock.module.css';

export default function KnowledgeCardBlock({ obj }: KnowledgeCardBlockProps) {
  const updateObject = useCanvasStore((s) => s.updateObject);
  const kind = getKnowledgeKind(obj);
  const meta = KNOWLEDGE_META[kind];

  const savedQuery = typeof obj.style?.knowledgeQuery === 'string' ? obj.style.knowledgeQuery : meta.defaultQuery;
  const savedData = obj.style?.knowledgeData as KnowledgeCardData | undefined;
  const bookProgress = typeof obj.style?.bookProgressPage === 'number' ? obj.style.bookProgressPage : 0;

  const [draftQuery, setDraftQuery] = useState(savedQuery);
  const [searchOpen, setSearchOpen] = useState(!savedData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoFetchedRef = useRef(false);

  const runLookup = useCallback(
    async (queryToFetch: string) => {
      const cleaned = queryToFetch.trim();
      if (!cleaned) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/knowledge?kind=${encodeURIComponent(kind)}&q=${encodeURIComponent(cleaned)}`
        );
        const json = (await res.json()) as KnowledgeApiResponse;
        if (!res.ok || !json.success || !json.data) {
          setError(json.error || `No ${meta.label.toLowerCase()} result found.`);
          return;
        }
        const liveStyle = useCanvasStore.getState().objects.find((o) => o.id === obj.id)?.style ?? obj.style;
        updateObject(obj.id, {
          content:
            json.data.kind === 'ticker'
              ? `${json.data.symbol} ${json.data.price}`
              : json.data.kind === 'package'
                ? `${json.data.name}@${json.data.version}`
                : json.data.title,
          style: {
            ...liveStyle,
            isKnowledgeCard: true,
            knowledgeKind: kind,
            knowledgeQuery: cleaned,
            knowledgeData: json.data,
          },
        });
        setSearchOpen(false);
      } catch {
        setError('Could not load live data right now.');
      } finally {
        setLoading(false);
      }
    },
    [kind, meta.label, obj.id, obj.style, updateObject]
  );

  useEffect(() => {
    if (savedData || autoFetchedRef.current || !savedQuery) return;
    autoFetchedRef.current = true;
    const timer = window.setTimeout(() => {
      void runLookup(savedQuery);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [savedData, savedQuery, runLookup]);

  const handleBookProgress = (nextPage: number) => {
    updateObject(obj.id, {
      style: { ...obj.style, bookProgressPage: nextPage },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(draftQuery);
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.kindTag}>{meta.label}</span>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setSearchOpen((v) => !v)}
            title="Change query"
            aria-label="Change query"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            disabled={loading}
            onClick={() => void runLookup(draftQuery || savedQuery)}
            title="Refresh live data"
            aria-label="Refresh live data"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>
        </div>
      </div>

      {searchOpen && (
        <form className={styles.searchForm} onSubmit={handleSubmit}>
          <input
            type="text"
            value={draftQuery}
            onChange={(e) => setDraftQuery(e.target.value)}
            placeholder={meta.placeholder}
            className={styles.searchInput}
          />
          <button type="submit" disabled={loading} className={styles.searchSubmit}>
            {loading ? '…' : 'Load'}
          </button>
        </form>
      )}

      <div className={styles.body}>
        {loading && !savedData && <div className={styles.stateBox}>Fetching live {meta.label.toLowerCase()}…</div>}

        {!loading && error && (
          <div className={styles.stateBox}>
            <span>{error}</span>
            <button type="button" className={styles.retryBtn} onClick={() => void runLookup(draftQuery || savedQuery)}>
              Retry
            </button>
          </div>
        )}

        {savedData && !error && (
          <>
            {savedData.kind === 'paper' && <PaperCardBody data={savedData} />}
            {savedData.kind === 'book' && (
              <BookCardBody
                data={savedData}
                progressPage={bookProgress}
                onProgressChange={handleBookProgress}
              />
            )}
            {savedData.kind === 'ticker' && <TickerCardBody data={savedData} />}
            {savedData.kind === 'package' && <PackageCardBody data={savedData} />}
          </>
        )}
      </div>
    </div>
  );
}

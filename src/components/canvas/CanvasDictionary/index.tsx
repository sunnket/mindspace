'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCanvasStore } from '@/store/canvasStore';
import DictionaryPopover from './DictionaryPopover';
import type { DictionaryLookupResponse, WordAnchor } from './types';
import styles from './CanvasDictionary.module.css';

const SINGLE_WORD_RE = /^[a-zA-Z][a-zA-Z'-]{1,31}$/;

function readSelectedCanvasWord(): WordAnchor | null {
  if (typeof window === 'undefined') return null;

  const active = document.activeElement as HTMLElement | null;
  if (
    active &&
    (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT') &&
    active.closest('.canvas-world')
  ) {
    const input = active as HTMLInputElement | HTMLTextAreaElement;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? 0;
    if (end > start) {
      const selected = input.value.slice(start, end).trim();
      if (SINGLE_WORD_RE.test(selected)) {
        const rect = input.getBoundingClientRect();
        return { word: selected, x: rect.left + rect.width / 2, y: rect.top };
      }
    }
  }

  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const text = sel.toString().trim();
  if (!SINGLE_WORD_RE.test(text)) return null;

  const range = sel.getRangeAt(0);
  const container =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as HTMLElement)
      : range.commonAncestorContainer.parentElement;
  if (!container || !container.closest('.canvas-world')) return null;

  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return { word: text, x: rect.left + rect.width / 2, y: rect.top };
}

function formatDefinitionCard(entry: DictionaryLookupResponse): string {
  const title = entry.phonetic ? `**${entry.word}**  \`${entry.phonetic}\`` : `**${entry.word}**`;
  const lines: string[] = [title];
  for (const m of (entry.meanings ?? []).slice(0, 2)) {
    const first = m.definitions[0];
    if (!first) continue;
    lines.push(`_${m.partOfSpeech}_ — ${first.definition}`);
    if (first.example) lines.push(`> "${first.example}"`);
  }
  if (entry.synonyms && entry.synonyms.length > 0) {
    lines.push(`**Synonyms:** ${entry.synonyms.slice(0, 5).join(', ')}`);
  }
  return lines.join('\n\n');
}

export default function CanvasDictionary() {
  const isTouring = useCanvasStore((s) => s.isTouring);
  const [anchor, setAnchor] = useState<WordAnchor | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [activeWord, setActiveWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DictionaryLookupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const closeAll = useCallback(() => {
    abortRef.current?.abort();
    setAnchor(null);
    setPopoverOpen(false);
    setHistory([]);
    setData(null);
    setError(null);
  }, []);

  const lookupWord = useCallback(async (word: string, pushHistory = false) => {
    const clean = word.trim();
    if (!clean) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPopoverOpen(true);
    setLoading(true);
    setError(null);
    setActiveWord((prev) => {
      if (pushHistory && prev && prev.toLowerCase() !== clean.toLowerCase()) {
        setHistory((h) => [...h, prev]);
      }
      return clean;
    });

    try {
      const res = await fetch(`/api/dictionary?word=${encodeURIComponent(clean)}`, {
        signal: controller.signal,
      });
      const json = (await res.json()) as DictionaryLookupResponse;
      if (!res.ok || !json.success) {
        setData(json);
        setError(json.error || `No definition found for "${clean}"`);
      } else {
        setData(json);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError('Could not reach the dictionary service right now.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const handleGoBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      void lookupWord(previous, false);
      return prev.slice(0, -1);
    });
  }, [lookupWord]);

  const handleDropCard = useCallback(
    (entry: DictionaryLookupResponse) => {
      const cam = useCanvasStore.getState().camera;
      const cx = (window.innerWidth / 2 - cam.x) / cam.zoom;
      const cy = (window.innerHeight / 2 - cam.y) / cam.zoom;
      const created = useCanvasStore.getState().addObject({
        type: 'card',
        x: Math.round(cx - 165),
        y: Math.round(cy - 110),
        width: 330,
        height: 220,
        content: formatDefinitionCard(entry),
      });
      useCanvasStore.getState().setSelectedId(created.id);
      closeAll();
    },
    [closeAll]
  );

  useEffect(() => {
    if (isTouring) return;

    const inspectSelection = () => {
      if (popoverOpen) return;
      const found = readSelectedCanvasWord();
      setAnchor(found);
    };

    const onMouseUp = (e: MouseEvent) => {
      if (containerRef.current?.contains(e.target as Node)) return;
      window.setTimeout(inspectSelection, 20);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (anchor || popoverOpen)) {
        e.stopPropagation();
        closeAll();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === 'd') {
        const found = readSelectedCanvasWord();
        if (found) {
          e.preventDefault();
          setAnchor(found);
          void lookupWord(found.word, false);
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current?.contains(e.target as Node)) return;
      if (popoverOpen) {
        closeAll();
      } else if (anchor) {
        setAnchor(null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (containerRef.current?.contains(e.target as Node)) return;
      if (anchor || popoverOpen) closeAll();
    };

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [anchor, popoverOpen, isTouring, closeAll, lookupWord]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !anchor) return;
    const width = popoverOpen ? 344 : 184;
    const height = popoverOpen ? 340 : 34;
    const left = Math.max(12, Math.min(anchor.x - width / 2, window.innerWidth - width - 12));
    const above = anchor.y - height - 12;
    const top = above >= 12 ? above : Math.min(anchor.y + 28, window.innerHeight - height - 12);
    el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }, [anchor, popoverOpen, data, loading]);

  if (isTouring) return null;

  return (
    <AnimatePresence>
      {anchor && (
        <div
          ref={containerRef}
          className={styles.anchor}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {!popoverOpen ? (
            <motion.button
              type="button"
              className={styles.pill}
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              onClick={() => void lookupWord(anchor.word, false)}
            >
              <span className={styles.pillIcon} aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </span>
              <span>Define &ldquo;{anchor.word}&rdquo;</span>
              <span className={styles.pillHint}>Alt+D</span>
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <DictionaryPopover
                queryWord={activeWord || anchor.word}
                loading={loading}
                data={data}
                error={error}
                canGoBack={history.length > 0}
                onGoBack={handleGoBack}
                onLookupWord={(nextWord) => void lookupWord(nextWord, true)}
                onDropCard={handleDropCard}
                onClose={closeAll}
              />
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}

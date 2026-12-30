'use client';

import React, { useRef, useEffect, useCallback, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvasStore } from '@/store/canvasStore';
import type { CanvasObjectData } from '@/lib/db';

const EMPTY_OBJECTS: CanvasObjectData[] = [];

export default function SpatialSearch() {
  const searchOpen = useCanvasStore((s) => s.searchOpen);
  const setSearchOpen = useCanvasStore((s) => s.setSearchOpen);
  const searchQuery = useCanvasStore((s) => s.searchQuery);
  const setSearchQuery = useCanvasStore((s) => s.setSearchQuery);
  const objects = useCanvasStore((s) => (s.searchOpen ? s.objects : EMPTY_OBJECTS));
  const setSelectedId = useCanvasStore((s) => s.setSelectedId);

  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(timer);
      useCanvasStore.getState().setSearchQuery('');
    };
  }, [searchOpen]);

  const results = useMemo(() => {
    if (!searchOpen) return EMPTY_OBJECTS;
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return EMPTY_OBJECTS;
    return objects.filter(
      (obj) =>
        obj.content?.toLowerCase().includes(trimmed) ||
        obj.type.toLowerCase().includes(trimmed)
    );
  }, [searchOpen, searchQuery, objects]);

  const activeIndex = Math.min(selectedIndex, Math.max(0, results.length - 1));

  const flyToObject = useCallback(
    (obj: CanvasObjectData) => {
      const targetZoom = 1;
      const targetX = window.innerWidth / 2 - (obj.x + obj.width / 2) * targetZoom;
      const targetY = window.innerHeight / 2 - (obj.y + obj.height / 2) * targetZoom;

      useCanvasStore.getState().animateCamera({ x: targetX, y: targetY, zoom: targetZoom }, 560);
      setSelectedId(obj.id);
      setSearchOpen(false);

      window.setTimeout(() => {
        const el = document.querySelector(`[data-object-id="${obj.id}"]`);
        if (el) {
          el.classList.add('result-pulse');
          window.setTimeout(() => el.classList.remove('result-pulse'), 4500);
        }
      }, 600);
    },
    [setSelectedId, setSearchOpen]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        flyToObject(results[activeIndex]);
      }
    },
    [results, activeIndex, flyToObject, setSearchOpen]
  );

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          className="search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setSearchOpen(false)}
        >
          <motion.div
            initial={{ y: -20, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -20, opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tool-panel overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4">
                <span className="text-[var(--text-muted)] text-lg">⌕</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search your mind space..."
                  className="flex-1 bg-transparent outline-none text-[var(--text-primary)] text-base placeholder:text-[var(--text-muted)] font-light"
                />
                <kbd className="px-2 py-0.5 rounded text-[10px] bg-[var(--bg-tertiary)] text-[var(--text-muted)] font-mono">
                  ESC
                </kbd>
              </div>

              {results.length > 0 && (
                <div className="border-t border-[var(--border)] max-h-60 overflow-y-auto">
                  {results.map((result, i) => (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => flyToObject(result)}
                      onMouseEnter={() => setSelectedIndex(i)}
                      className={`w-full text-left px-5 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                        i === activeIndex
                          ? 'bg-[var(--accent-subtle)]'
                          : 'hover:bg-[var(--bg-secondary)]'
                      }`}
                    >
                      <span className="text-xs text-[var(--text-muted)] w-8 text-center">
                        {result.type === 'heading'
                          ? 'H'
                          : result.type === 'text'
                            ? 'T'
                            : result.type === 'sticky'
                              ? '◻'
                              : result.type === 'card'
                                ? '▭'
                                : '◎'}
                      </span>
                      <span className="text-sm text-[var(--text-primary)] truncate flex-1">
                        {result.content || `Untitled ${result.type}`}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">↵ fly to</span>
                    </button>
                  ))}
                </div>
              )}

              {searchQuery && results.length === 0 && (
                <div className="border-t border-[var(--border)] px-5 py-6 text-center text-sm text-[var(--text-muted)]">
                  No thoughts found for &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

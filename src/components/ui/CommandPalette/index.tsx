'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvasStore } from '@/store/canvasStore';
import { getTopLevelCanvasStates, type CanvasObjectData, type CanvasState } from '@/lib/db';
import { buildAllPaletteCommands } from './buildCommands';
import { rankCommands } from './fuzzy';
import type { PaletteCategory, PaletteCommand } from './types';
import styles from './CommandPalette.module.css';

const EMPTY_OBJECTS: CanvasObjectData[] = [];

export default function CommandPalette() {
  const router = useRouter();
  const isOpen = useCanvasStore((s) => s.commandPaletteOpen);
  const setOpen = useCanvasStore((s) => s.setCommandPaletteOpen);
  const objects = useCanvasStore((s) => (s.commandPaletteOpen ? s.objects : EMPTY_OBJECTS));
  const selectedCount = useCanvasStore((s) => (s.commandPaletteOpen ? s.selectedIds.length : 0));
  const activeCanvasId = useCanvasStore((s) => (s.commandPaletteOpen ? s.urlCanvasId : 'root'));

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [boards, setBoards] = useState<CanvasState[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const focusTimer = window.setTimeout(() => {
      setQuery('');
      setSelectedIndex(0);
      inputRef.current?.focus();
    }, 30);

    void getTopLevelCanvasStates()
      .then((list) => {
        if (active) setBoards(list);
      })
      .catch(() => {
        if (active) setBoards([]);
      });

    return () => {
      active = false;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  const navigate = useCallback((href: string) => router.push(href), [router]);

  const allCommands = useMemo(() => {
    if (!isOpen) return [] as PaletteCommand[];
    return buildAllPaletteCommands(objects, selectedCount, boards, activeCanvasId, navigate);
  }, [isOpen, objects, selectedCount, boards, activeCanvasId, navigate]);

  const filtered = useMemo(() => {
    if (!isOpen) return [] as PaletteCommand[];
    const ranked = rankCommands(allCommands, query);
    return query.trim() ? ranked.slice(0, 40) : ranked.slice(0, 32);
  }, [isOpen, allCommands, query]);

  const activeIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  const runCommand = useCallback(
    (cmd: PaletteCommand) => {
      setOpen(false);
      cmd.action();
    },
    [setOpen]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        runCommand(filtered[activeIndex]);
      }
    },
    [filtered, activeIndex, runCommand, setOpen]
  );

  const grouped = useMemo(() => {
    if (query.trim()) return [{ category: null as PaletteCategory | null, items: filtered }];
    const map = new Map<PaletteCategory, PaletteCommand[]>();
    for (const cmd of filtered) {
      const bucket = map.get(cmd.category) ?? [];
      bucket.push(cmd);
      map.set(cmd.category, bucket);
    }
    return Array.from(map.entries()).map(([category, items]) => ({ category, items }));
  }, [filtered, query]);

  const scrollActiveIntoView = (el: HTMLButtonElement | null, active: boolean) => {
    if (el && active) el.scrollIntoView({ block: 'nearest' });
  };

  let runningIndex = -1;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className={styles.panel}
            initial={{ y: -12, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -10, opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.searchRow}>
              <span className={styles.searchIcon} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Search tools, knowledge cards, themes, blocks, or boards…"
                className={styles.input}
              />
              <kbd className={styles.kbd}>ESC</kbd>
            </div>

            <div className={styles.list}>
              {filtered.length === 0 ? (
                <div className={styles.empty}>No commands match &ldquo;{query}&rdquo;</div>
              ) : (
                grouped.map(({ category, items }) => (
                  <div key={category ?? 'results'}>
                    {category && <div className={styles.sectionHeader}>{category}</div>}
                    {items.map((cmd) => {
                      runningIndex += 1;
                      const idx = runningIndex;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={cmd.id}
                          type="button"
                          ref={(el) => scrollActiveIntoView(el, isActive)}
                          onClick={() => runCommand(cmd)}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={`${styles.item} ${isActive ? styles.itemActive : ''}`}
                        >
                          {cmd.swatch && (
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 16 16"
                              className={styles.swatch}
                              aria-hidden="true"
                            >
                              <defs>
                                <linearGradient id={`swatch-${cmd.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                  <stop offset="0%" stopColor={cmd.swatch[0]} />
                                  <stop offset="100%" stopColor={cmd.swatch[1]} />
                                </linearGradient>
                              </defs>
                              <circle cx="8" cy="8" r="8" fill={`url(#swatch-${cmd.id})`} />
                            </svg>
                          )}
                          <span className={styles.itemBody}>
                            <span className={styles.itemLabel}>{cmd.label}</span>
                            {cmd.subtitle && <span className={styles.itemSub}>{cmd.subtitle}</span>}
                          </span>
                          {cmd.badge && <span className={styles.badge}>{cmd.badge}</span>}
                          {!cmd.badge && query.trim() && <span className={styles.badge}>{cmd.category}</span>}
                          {cmd.shortcut && <kbd className={styles.kbd}>{cmd.shortcut}</kbd>}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className={styles.footer}>
              <div className={styles.footerHints}>
                <span className={styles.footerHint}>
                  <kbd className={styles.kbd}>↑↓</kbd> Navigate
                </span>
                <span className={styles.footerHint}>
                  <kbd className={styles.kbd}>↵</kbd> Run
                </span>
              </div>
              <span>{filtered.length} commands</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

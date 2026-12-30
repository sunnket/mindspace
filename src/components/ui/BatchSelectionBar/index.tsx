'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCanvasStore } from '@/store/canvasStore';
import { deleteObject as dbDeleteObject } from '@/lib/db';
import type { AlignAxis } from '@/lib/batchLayout';
import styles from './BatchSelectionBar.module.css';

interface AlignAction {
  axis: AlignAxis;
  label: string;
  icon: React.ReactNode;
}

const ALIGN_ACTIONS: AlignAction[] = [
  {
    axis: 'left',
    label: 'Align left',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="4" y1="3" x2="4" y2="21" />
        <rect x="8" y="6" width="12" height="4" rx="1" />
        <rect x="8" y="14" width="8" height="4" rx="1" />
      </svg>
    ),
  },
  {
    axis: 'center',
    label: 'Align horizontal center',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="12" y1="3" x2="12" y2="21" />
        <rect x="5" y="6" width="14" height="4" rx="1" />
        <rect x="7" y="14" width="10" height="4" rx="1" />
      </svg>
    ),
  },
  {
    axis: 'right',
    label: 'Align right',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="20" y1="3" x2="20" y2="21" />
        <rect x="4" y="6" width="12" height="4" rx="1" />
        <rect x="8" y="14" width="8" height="4" rx="1" />
      </svg>
    ),
  },
  {
    axis: 'top',
    label: 'Align top',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="3" y1="4" x2="21" y2="4" />
        <rect x="6" y="8" width="4" height="12" rx="1" />
        <rect x="14" y="8" width="4" height="8" rx="1" />
      </svg>
    ),
  },
  {
    axis: 'middle',
    label: 'Align vertical middle',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="3" y1="12" x2="21" y2="12" />
        <rect x="6" y="5" width="4" height="14" rx="1" />
        <rect x="14" y="7" width="4" height="10" rx="1" />
      </svg>
    ),
  },
  {
    axis: 'bottom',
    label: 'Align bottom',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="3" y1="20" x2="21" y2="20" />
        <rect x="6" y="4" width="4" height="12" rx="1" />
        <rect x="14" y="8" width="4" height="8" rx="1" />
      </svg>
    ),
  },
];

export default function BatchSelectionBar() {
  const selectedIds = useCanvasStore((s) => s.selectedIds);
  const isTouring = useCanvasStore((s) => s.isTouring);
  const readOnly = useCanvasStore((s) => s.readOnly);
  const alignSelected = useCanvasStore((s) => s.alignSelected);
  const distributeSelected = useCanvasStore((s) => s.distributeSelected);
  const tidySelectedGrid = useCanvasStore((s) => s.tidySelectedGrid);
  const wrapSelectedInFrame = useCanvasStore((s) => s.wrapSelectedInFrame);
  const duplicateSelected = useCanvasStore((s) => s.duplicateSelected);
  const deleteSelected = useCanvasStore((s) => s.deleteSelected);
  const clearSelection = useCanvasStore((s) => s.clearSelection);

  const visible = selectedIds.length >= 2 && !isTouring && !readOnly;
  const canDistribute = selectedIds.length >= 3;

  const handleDeleteAll = () => {
    const idsToDelete = [...useCanvasStore.getState().selectedIds];
    deleteSelected();
    idsToDelete.forEach((id) => {
      void dbDeleteObject(id);
    });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="toolbar"
          aria-label="Multi-selection batch actions"
          className={`${styles.bar} flow-hideable`}
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.96 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span className={styles.countBadge}>
            <span className={styles.countDot} aria-hidden="true" />
            {selectedIds.length} selected
          </span>

          <span className={styles.divider} aria-hidden="true" />

          <div className={styles.group} role="group" aria-label="Align">
            {ALIGN_ACTIONS.map(({ axis, label, icon }) => (
              <button
                key={axis}
                type="button"
                className={styles.iconBtn}
                onClick={() => alignSelected(axis)}
                title={label}
                aria-label={label}
              >
                {icon}
              </button>
            ))}
          </div>

          <span className={styles.divider} aria-hidden="true" />

          <div className={styles.group} role="group" aria-label="Distribute and tidy">
            <button
              type="button"
              className={styles.iconBtn}
              disabled={!canDistribute}
              onClick={() => distributeSelected('horizontal')}
              title={canDistribute ? 'Distribute horizontally' : 'Select 3+ items to distribute'}
              aria-label="Distribute horizontally"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="4" x2="4" y2="20" />
                <rect x="10" y="7" width="4" height="10" rx="1" />
                <line x1="20" y1="4" x2="20" y2="20" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.iconBtn}
              disabled={!canDistribute}
              onClick={() => distributeSelected('vertical')}
              title={canDistribute ? 'Distribute vertically' : 'Select 3+ items to distribute'}
              aria-label="Distribute vertically"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="4" x2="20" y2="4" />
                <rect x="7" y="10" width="10" height="4" rx="1" />
                <line x1="4" y1="20" x2="20" y2="20" />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.labelBtn}`}
              onClick={() => tidySelectedGrid()}
              title="Arrange into tidy grid"
              aria-label="Tidy grid"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <span>Tidy</span>
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.labelBtn}`}
              onClick={() => wrapSelectedInFrame()}
              title="Wrap selection in a frame"
              aria-label="Wrap in frame"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="3" strokeDasharray="4 3" />
              </svg>
              <span>Frame</span>
            </button>
          </div>

          <span className={styles.divider} aria-hidden="true" />

          <div className={styles.group} role="group" aria-label="Duplicate and delete">
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => duplicateSelected()}
              title="Duplicate selected"
              aria-label="Duplicate selected"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="9" width="12" height="12" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.dangerBtn}`}
              onClick={handleDeleteAll}
              title="Delete selected"
              aria-label="Delete selected"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.closeBtn}`}
              onClick={() => clearSelection()}
              title="Clear selection (Esc)"
              aria-label="Clear selection"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

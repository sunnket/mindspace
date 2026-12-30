'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  formatAbsoluteTime,
  formatRelativeTime,
  getBlockEditStatus,
  type BlockEditStatusKind,
} from '@/lib/blockTimestamps';
import styles from './BlockTimestamp.module.css';
import type { BlockTimestampPopoverProps } from './types';

function stopEvent(event: React.MouseEvent | React.PointerEvent): void {
  event.stopPropagation();
}

function getStatusDotClass(kind: BlockEditStatusKind): string {
  if (kind === 'edited') return styles.dotEdited;
  if (kind === 'updated') return styles.dotUpdated;
  return styles.dotUnedited;
}

function BlockTimestampPopover({
  createdAt,
  updatedAt,
  editedAt,
  now,
  placeAbove,
  alignLeft,
}: BlockTimestampPopoverProps) {
  const editStatus = useMemo(
    () => getBlockEditStatus(createdAt, updatedAt, editedAt),
    [createdAt, updatedAt, editedAt]
  );

  const createdRelative = formatRelativeTime(createdAt, now);
  const createdAbsolute = formatAbsoluteTime(createdAt);
  const editRelative = editStatus.timestamp ? formatRelativeTime(editStatus.timestamp, now) : null;
  const editAbsolute = editStatus.timestamp ? formatAbsoluteTime(editStatus.timestamp) : null;

  const popoverClass = [
    styles.popover,
    placeAbove ? styles.popoverAbove : styles.popoverBelow,
    alignLeft ? styles.popoverLeft : styles.popoverRight,
  ].join(' ');

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: placeAbove ? 4 : -4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: placeAbove ? 4 : -4, scale: 0.96 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className={popoverClass}
      onMouseDown={stopEvent}
      onPointerDown={stopEvent}
      onClick={stopEvent}
      onDoubleClick={stopEvent}
    >
      <div className={styles.section}>
        <div className={styles.rowHeader}>
          <div className={styles.labelGroup}>
            <span className={`${styles.dot} ${styles.dotCreated}`} />
            <span className={styles.label}>Created</span>
          </div>
          <span className={styles.relative}>{createdRelative}</span>
        </div>
        <div className={styles.timestamp}>{createdAbsolute}</div>
      </div>

      <div className={styles.divider} />

      <div className={styles.section}>
        <div className={styles.rowHeader}>
          <div className={styles.labelGroup}>
            <span className={`${styles.dot} ${getStatusDotClass(editStatus.kind)}`} />
            <span className={styles.label}>{editStatus.label}</span>
          </div>
          {editRelative && <span className={styles.relative}>{editRelative}</span>}
        </div>
        <div className={`${styles.timestamp} ${editAbsolute ? '' : styles.timestampMuted}`}>
          {editAbsolute ?? 'No changes since creation'}
        </div>
      </div>
    </motion.div>
  );
}

export default BlockTimestampPopover;

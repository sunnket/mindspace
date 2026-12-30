'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  formatAbsoluteTime,
  formatCompactCreatedTime,
  toTimestampMs,
} from '@/lib/blockTimestamps';
import BlockTimestampPopover from './BlockTimestampPopover';
import ClockIcon from './ClockIcon';
import styles from './BlockTimestamp.module.css';
import type { BlockTimestampProps } from './types';

const CLOCK_TICK_MS = 30_000;

function stopEvent(event: React.MouseEvent | React.PointerEvent): void {
  event.stopPropagation();
}

/**
 * Minimal corner timestamp pill shown when hovering a block. Clicking it
 * toggles a compact popover displaying both creation time and last edited status.
 */
function BlockTimestamp({
  createdAt,
  updatedAt,
  editedAt,
  objectType,
  visible,
  blocked,
  onOpenChange,
}: BlockTimestampProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isInsideCorner = objectType === 'frame' || objectType === 'mirror';
  const alignLeft = objectType === 'text' || objectType === 'heading';
  const effectiveOpen = isOpen && !blocked;
  const isShowing = !blocked && (visible || effectiveOpen);

  useEffect(() => {
    onOpenChange?.(effectiveOpen);
    return () => onOpenChange?.(false);
  }, [effectiveOpen, onOpenChange]);

  useEffect(() => {
    if (!isShowing) return;
    const immediate = window.setTimeout(() => setNow(Date.now()), 0);
    const interval = window.setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [isShowing]);

  useEffect(() => {
    if (!effectiveOpen) return;

    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutside, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [effectiveOpen]);

  const parsedUpdated = toTimestampMs(updatedAt);
  const parsedEdited = toTimestampMs(editedAt);
  const resolvedCreated = toTimestampMs(createdAt) ?? parsedUpdated ?? parsedEdited;
  if (!resolvedCreated) return null;

  const compactCreated = formatCompactCreatedTime(resolvedCreated, now);
  const fullCreated = formatAbsoluteTime(resolvedCreated);
  const positionClass = isInsideCorner
    ? styles.posInside
    : alignLeft
      ? styles.posLeft
      : styles.posRight;

  const handleToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    setNow(Date.now());
    setIsOpen((prev) => !prev);
  };

  return (
    <div
      ref={wrapperRef}
      className={`block-timestamp ${styles.wrapper} ${positionClass} ${effectiveOpen ? 'z-[120]' : 'z-[95]'}`}
      onMouseEnter={() => setNow(Date.now())}
      onMouseDown={stopEvent}
      onPointerDown={stopEvent}
      onClick={stopEvent}
      onDoubleClick={stopEvent}
    >
      <AnimatePresence>
        {isShowing && (
          <motion.button
            key="pill"
            type="button"
            aria-expanded={effectiveOpen}
            aria-label={`Created ${fullCreated}. Click to view last edited status`}
            title={`Created ${fullCreated} · Click for edit status`}
            initial={{ opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            onMouseDown={stopEvent}
            onPointerDown={stopEvent}
            onClick={handleToggle}
            onDoubleClick={stopEvent}
            className={`${styles.pill} ${effectiveOpen ? styles.pillActive : ''}`}
          >
            <ClockIcon />
            <span>Created {compactCreated}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {effectiveOpen && (
          <BlockTimestampPopover
            key="popover"
            createdAt={resolvedCreated}
            updatedAt={parsedUpdated}
            editedAt={parsedEdited}
            now={now}
            placeAbove={isInsideCorner}
            alignLeft={alignLeft}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default BlockTimestamp;

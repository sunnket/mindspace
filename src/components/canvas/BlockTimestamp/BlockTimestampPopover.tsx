'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  formatAbsoluteTime,
  formatRelativeTime,
  getBlockEditStatus,
  type BlockEditStatusKind,
} from '@/lib/blockTimestamps';
import type { BlockTimestampPopoverProps } from './types';

function stopEvent(event: React.MouseEvent | React.PointerEvent): void {
  event.stopPropagation();
}

function getStatusDotClass(kind: BlockEditStatusKind): string {
  if (kind === 'edited') return 'bg-[var(--accent)]';
  if (kind === 'updated') return 'bg-[var(--text-secondary)]';
  return 'bg-[var(--text-tertiary)] opacity-60';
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

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: placeAbove ? 4 : -4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: placeAbove ? 4 : -4, scale: 0.96 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className={`absolute z-[120] min-w-[216px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-2.5 shadow-[var(--shadow-lg)] backdrop-blur-md ${
        alignLeft ? 'left-0' : 'right-0'
      } ${placeAbove ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
      onMouseDown={stopEvent}
      onPointerDown={stopEvent}
      onClick={stopEvent}
      onDoubleClick={stopEvent}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-tertiary)] opacity-70" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
              Created
            </span>
          </div>
          <span className="text-[10px] font-medium tabular-nums text-[var(--text-tertiary)]">
            {createdRelative}
          </span>
        </div>
        <div className="-mt-1 pl-3 text-[11px] font-medium tabular-nums text-[var(--text-primary)]">
          {createdAbsolute}
        </div>

        <div className="h-px w-full bg-[var(--border)]" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${getStatusDotClass(editStatus.kind)}`} />
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
              {editStatus.label}
            </span>
          </div>
          {editRelative && (
            <span className="text-[10px] font-medium tabular-nums text-[var(--text-secondary)]">
              {editRelative}
            </span>
          )}
        </div>
        <div className="-mt-1 pl-3 text-[11px] font-medium tabular-nums text-[var(--text-primary)]">
          {editAbsolute ?? (
            <span className="text-[var(--text-tertiary)]">No changes since creation</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default BlockTimestampPopover;

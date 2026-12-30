import type { CanvasObjectData } from '@/lib/db';

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const EDIT_TOLERANCE_MS = 1_000;

/**
 * Style keys that represent layout, organization, or UI state rather than
 * edits to the block's own content or appearance.
 */
const NON_EDIT_STYLE_KEYS = new Set<string>([
  'commentOffset',
  'commentWidth',
  'commentHeight',
  'frameParentId',
  'stackId',
  'stackOrder',
  'pocketedFrom',
  'pocketedAt',
  'pocketWidth',
  'pocketHeight',
  'isMinimized',
  'isResized',
  'authorId',
  'authorColor',
  'carryContents',
  'toggleCollapsed',
  'isFavorite',
]);

export type BlockEditStatusKind = 'edited' | 'updated' | 'unedited';

export interface BlockEditStatus {
  kind: BlockEditStatusKind;
  label: string;
  timestamp: number | null;
}

/**
 * Normalizes epoch millis, epoch seconds, numeric strings (Postgres bigint),
 * or ISO timestamp strings into valid JS epoch milliseconds.
 */
export function toTimestampMs(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw < 1e11 ? Math.round(raw * 1000) : raw;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 1e11 ? Math.round(asNum * 1000) : asNum;
    }
    const parsed = Date.parse(trimmed);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return undefined;
}

function valuesDiffer(prevValue: unknown, nextValue: unknown): boolean {
  if (Object.is(prevValue, nextValue)) return false;
  if (
    prevValue === null ||
    nextValue === null ||
    typeof prevValue !== 'object' ||
    typeof nextValue !== 'object'
  ) {
    return true;
  }
  try {
    return JSON.stringify(prevValue) !== JSON.stringify(nextValue);
  } catch {
    return true;
  }
}

/**
 * Returns true when an update mutates a block's content or meaningful style
 * (as opposed to moving, resizing, reordering, toggling transient chrome,
 * or filling in a brand-new blank block for the very first time).
 */
export function isContentEditUpdate(
  prev: CanvasObjectData,
  updates: Partial<CanvasObjectData>
): boolean {
  if (updates.content !== undefined && updates.content !== prev.content) {
    const isInitialFill =
      prev.content.trim() === '' &&
      prev.editedAt === undefined &&
      !updates.style;
    if (!isInitialFill) {
      return true;
    }
  }
  if (!updates.style) return false;

  const prevStyle = prev.style ?? {};
  const nextStyle = updates.style;
  const keys = new Set([...Object.keys(prevStyle), ...Object.keys(nextStyle)]);

  for (const key of keys) {
    if (NON_EDIT_STYLE_KEYS.has(key)) continue;
    if (valuesDiffer(prevStyle[key], nextStyle[key])) {
      return true;
    }
  }
  return false;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Short human-readable relative label ("Just now", "5m ago", "2h ago", "3d ago").
 */
export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  if (diff < 45_000) return 'Just now';
  if (diff < HOUR_MS) return `${Math.max(1, Math.floor(diff / MINUTE_MS))}m ago`;
  if (diff < DAY_MS) return `${Math.floor(diff / HOUR_MS)}h ago`;

  const days = Math.floor(diff / DAY_MS);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;

  const date = new Date(timestamp);
  const current = new Date(now);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === current.getFullYear() ? undefined : 'numeric',
  });
}

/**
 * Compact timestamp label tailored for the small corner badge on hover.
 */
export function formatCompactCreatedTime(timestamp: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  if (diff < 45_000) return 'Just now';
  if (diff < HOUR_MS) return `${Math.max(1, Math.floor(diff / MINUTE_MS))}m ago`;

  const date = new Date(timestamp);
  const current = new Date(now);
  if (isSameCalendarDay(date, current)) {
    return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  const yesterday = new Date(current);
  yesterday.setDate(current.getDate() - 1);
  if (isSameCalendarDay(date, yesterday)) return 'Yesterday';

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === current.getFullYear() ? undefined : 'numeric',
  });
}

/**
 * Exact date and time label shown inside the expanded timestamp popover.
 */
export function formatAbsoluteTime(timestamp: number): string {
  const date = new Date(timestamp);
  const datePart = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

/**
 * Derives the honest edit status for a block, distinguishing tracked content
 * edits (`editedAt`) from legacy `updatedAt` timestamps on pre-migration rows.
 */
export function getBlockEditStatus(
  createdAt: number,
  updatedAt?: number,
  editedAt?: number
): BlockEditStatus {
  if (typeof editedAt === 'number' && Number.isFinite(editedAt) && editedAt - createdAt > EDIT_TOLERANCE_MS) {
    return { kind: 'edited', label: 'Last edited', timestamp: editedAt };
  }
  if (
    editedAt === undefined &&
    typeof updatedAt === 'number' &&
    Number.isFinite(updatedAt) &&
    updatedAt - createdAt > EDIT_TOLERANCE_MS
  ) {
    return { kind: 'updated', label: 'Last updated', timestamp: updatedAt };
  }
  return { kind: 'unedited', label: 'Not edited yet', timestamp: null };
}

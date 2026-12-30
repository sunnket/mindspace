import type { CanvasObjectData } from '@/lib/db';

export interface BlockTimestampProps {
  createdAt?: number;
  updatedAt?: number;
  editedAt?: number;
  objectType: CanvasObjectData['type'];
  visible: boolean;
  blocked: boolean;
  onOpenChange?: (open: boolean) => void;
}

export interface BlockTimestampPopoverProps {
  createdAt: number;
  updatedAt?: number;
  editedAt?: number;
  now: number;
  placeAbove: boolean;
  alignLeft: boolean;
}

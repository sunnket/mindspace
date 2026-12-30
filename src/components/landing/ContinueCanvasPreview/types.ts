import type { CanvasBackground } from '@/lib/canvasTheme';
import type {
  CanvasObjectData,
  ConnectionData,
  DrawingStroke,
  HeroPinSpot,
} from '@/lib/db';

export interface ContinueCanvasPreviewProps {
  canvasId: string;
  objects: CanvasObjectData[];
  connections: ConnectionData[];
  strokes: DrawingStroke[];
  camera?: { x: number; y: number; zoom: number };
  background?: CanvasBackground;
  heroPin?: HeroPinSpot | null;
  onOpenCanvas: () => void;
  onPinChange?: (pin: HeroPinSpot | null) => void;
}

export interface PreviewBlockProps {
  obj: CanvasObjectData;
  isDarkBoard: boolean;
  boardPaperHex: string;
}

export interface PreviewStrokesProps {
  strokes: DrawingStroke[];
}

export interface PreviewControlsProps {
  zoom: number;
  pinnedSpot: HeroPinSpot | null;
  isAtPin: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPinCurrent: () => void;
  onUnpin: () => void;
  onGoToPin: () => void;
  onOpenCanvas: () => void;
}

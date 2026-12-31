import type { CanvasBackground } from '@/lib/canvasTheme';
import type {
  CanvasObjectData,
  ConnectionData,
  DrawingStroke,
  HeroPinSpot,
  HeroWallpaper,
} from '@/lib/db';

export interface ContinueCanvasPreviewProps {
  canvasId: string;
  objects: CanvasObjectData[];
  connections: ConnectionData[];
  strokes: DrawingStroke[];
  camera?: { x: number; y: number; zoom: number };
  background?: CanvasBackground;
  heroPin?: HeroPinSpot | null;
  heroWallpaper?: HeroWallpaper | null;
  extraGalleryUrls?: string[];
  onPinChange?: (pin: HeroPinSpot | null) => void;
  onWallpaperChange?: (wallpaper: HeroWallpaper | null) => void;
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
  wallpaper: HeroWallpaper | null;
  extraGalleryUrls?: string[];
  galleryOpen: boolean;
  onGalleryOpenChange: (open: boolean) => void;
  onWallpaperSelect: (next: HeroWallpaper | null) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onPinCurrent: () => void;
  onUnpin: () => void;
  onGoToPin: () => void;
}

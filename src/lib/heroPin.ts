import { updateCanvasHeroPin, type CanvasObjectData, type HeroPinSpot } from './db';
import { syncCanvasMetaToCloud } from './syncService';

const HERO_PIN_STORAGE_KEY = 'mindspace_hero_pins_v1';

export const PREVIEW_MIN_ZOOM = 0.08;
export const PREVIEW_MAX_ZOOM = 1.85;
const DEFAULT_PREVIEW_SCALE_RATIO = 0.34;
const PIN_MATCH_SCREEN_PX_EPSILON = 5;
const PIN_MATCH_ZOOM_EPSILON = 0.015;

function clampZoom(zoom: number): number {
  return Math.min(PREVIEW_MAX_ZOOM, Math.max(PREVIEW_MIN_ZOOM, zoom));
}

export function normalizePinSpot(spot: HeroPinSpot): HeroPinSpot {
  return {
    x: Math.round(spot.x * 10) / 10,
    y: Math.round(spot.y * 10) / 10,
    zoom: Math.round(clampZoom(spot.zoom) * 1000) / 1000,
  };
}

function readPinMap(): Record<string, HeroPinSpot> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(HERO_PIN_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, HeroPinSpot>;
  } catch {
    return {};
  }
}

function writePinMap(map: Record<string, HeroPinSpot>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HERO_PIN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / private-mode errors.
  }
}

export function clearAllLocalHeroPins(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HERO_PIN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getStoredHeroPin(canvasId: string, dbPin?: HeroPinSpot | null): HeroPinSpot | null {
  const localPin = readPinMap()[canvasId];
  const candidate = dbPin !== undefined ? (dbPin ?? localPin ?? null) : (localPin ?? null);
  if (
    candidate &&
    Number.isFinite(candidate.x) &&
    Number.isFinite(candidate.y) &&
    Number.isFinite(candidate.zoom)
  ) {
    return normalizePinSpot(candidate);
  }
  return null;
}

export async function saveStoredHeroPin(
  canvasId: string,
  spot: HeroPinSpot | null
): Promise<void> {
  const map = readPinMap();
  const normalized = spot ? normalizePinSpot(spot) : null;
  if (normalized) {
    map[canvasId] = normalized;
  } else {
    delete map[canvasId];
  }
  writePinMap(map);

  try {
    await updateCanvasHeroPin(canvasId, normalized);
    await syncCanvasMetaToCloud(canvasId);
  } catch (err) {
    console.error('Failed to persist hero pin:', err);
  }
}

export function isSamePinSpot(a: HeroPinSpot | null, b: HeroPinSpot): boolean {
  if (!a) return false;
  const scale = Math.max(0.05, b.zoom);
  const dxScreen = Math.abs(a.x - b.x) * scale;
  const dyScreen = Math.abs(a.y - b.y) * scale;
  return (
    dxScreen <= PIN_MATCH_SCREEN_PX_EPSILON &&
    dyScreen <= PIN_MATCH_SCREEN_PX_EPSILON &&
    Math.abs(a.zoom - b.zoom) <= PIN_MATCH_ZOOM_EPSILON
  );
}

/**
 * Resolves the initial world center (x, y) and zoom for the Continue preview:
 * 1. If the user pinned a spot, always show that pinned spot.
 * 2. Otherwise show where the user actually left off (their saved canvas camera).
 * 3. If the camera was never moved from (0, 0, 1) and objects live elsewhere,
 *    gracefully center on the objects so the preview is never blank.
 */
export function computeInitialPreviewView(
  camera: { x: number; y: number; zoom: number } | undefined,
  objects: CanvasObjectData[],
  pinnedSpot: HeroPinSpot | null,
  containerWidth: number,
  containerHeight: number
): HeroPinSpot {
  if (pinnedSpot) {
    return normalizePinSpot(pinnedSpot);
  }

  const vpW = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vpH = typeof window !== 'undefined' ? window.innerHeight : 900;
  const cam = camera ?? { x: 0, y: 0, zoom: 1 };
  const safeCamZoom = cam.zoom > 0 ? cam.zoom : 1;
  const hasMovedCamera =
    Math.abs(cam.x) > 1 || Math.abs(cam.y) > 1 || Math.abs(safeCamZoom - 1) > 0.01;

  const leftOffX = (vpW / 2 - cam.x) / safeCamZoom;
  const leftOffY = (vpH / 2 - cam.y) / safeCamZoom;
  const ratio = Math.min(containerWidth / vpW, containerHeight / vpH) || DEFAULT_PREVIEW_SCALE_RATIO;
  const leftOffZoom = clampZoom(safeCamZoom * Math.max(ratio, DEFAULT_PREVIEW_SCALE_RATIO));

  if (hasMovedCamera || objects.length === 0) {
    return normalizePinSpot({ x: leftOffX, y: leftOffY, zoom: leftOffZoom });
  }

  const visibleObjects = objects.filter((o) => !o.style?.isMinimized);
  if (visibleObjects.length === 0) {
    return normalizePinSpot({ x: leftOffX, y: leftOffY, zoom: leftOffZoom });
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const o of visibleObjects) {
    minX = Math.min(minX, o.x);
    minY = Math.min(minY, o.y);
    maxX = Math.max(maxX, o.x + o.width);
    maxY = Math.max(maxY, o.y + o.height);
  }
  const boxW = Math.max(160, maxX - minX + 120);
  const boxH = Math.max(120, maxY - minY + 120);
  const fitZoom = clampZoom(Math.min(containerWidth / boxW, containerHeight / boxH, 0.72));

  return normalizePinSpot({
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
    zoom: fitZoom,
  });
}

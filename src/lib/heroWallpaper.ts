import { updateCanvasHeroWallpaper, type HeroWallpaper } from './db';
import { syncCanvasMetaToCloud } from './syncService';

const HERO_WALLPAPER_MAP_KEY = 'mindspace_hero_wallpapers_v1';
const HERO_GALLERY_LIST_KEY = 'mindspace_hero_wallpaper_gallery_v1';
const MAX_GALLERY_ITEMS = 9;
const MAX_IMAGE_WIDTH = 1280;
const MAX_IMAGE_HEIGHT = 720;
const COMPRESS_QUALITY = 0.84;

function readWallpaperMap(): Record<string, HeroWallpaper> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(HERO_WALLPAPER_MAP_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, HeroWallpaper>) : {};
  } catch {
    return {};
  }
}

function writeWallpaperMap(map: Record<string, HeroWallpaper>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HERO_WALLPAPER_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors.
  }
}

export function getWallpaperGallery(seedUrl?: string | null): string[] {
  if (typeof window === 'undefined') return seedUrl ? [seedUrl] : [];
  try {
    const raw = window.localStorage.getItem(HERO_GALLERY_LIST_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const valid = Array.isArray(list) ? list.filter((u) => typeof u === 'string' && u.length > 0) : [];
    if (seedUrl && !valid.includes(seedUrl)) {
      return [seedUrl, ...valid].slice(0, MAX_GALLERY_ITEMS);
    }
    return valid.slice(0, MAX_GALLERY_ITEMS);
  } catch {
    return seedUrl ? [seedUrl] : [];
  }
}

export function addImageToWallpaperGallery(url: string): string[] {
  const current = getWallpaperGallery();
  const next = [url, ...current.filter((item) => item !== url)].slice(0, MAX_GALLERY_ITEMS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HERO_GALLERY_LIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors.
    }
  }
  return next;
}

export function removeImageFromWallpaperGallery(url: string): string[] {
  const next = getWallpaperGallery().filter((item) => item !== url);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HERO_GALLERY_LIST_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }
  return next;
}

export function clearAllLocalHeroWallpapers(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HERO_WALLPAPER_MAP_KEY);
    window.localStorage.removeItem(HERO_GALLERY_LIST_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getStoredHeroWallpaper(
  canvasId: string,
  dbWallpaper?: HeroWallpaper | null
): HeroWallpaper | null {
  const local = readWallpaperMap()[canvasId];
  const candidate = dbWallpaper !== undefined ? (dbWallpaper ?? local ?? null) : (local ?? null);
  if (candidate && typeof candidate.url === 'string' && candidate.url.length > 0) {
    return {
      url: candidate.url,
      mode: candidate.mode === 'cover' ? 'cover' : 'backdrop',
      dim: typeof candidate.dim === 'number' ? candidate.dim : 0.24,
    };
  }
  return null;
}

export async function saveStoredHeroWallpaper(
  canvasId: string,
  wallpaper: HeroWallpaper | null
): Promise<void> {
  const map = readWallpaperMap();
  if (wallpaper) {
    map[canvasId] = wallpaper;
    addImageToWallpaperGallery(wallpaper.url);
  } else {
    delete map[canvasId];
  }
  writeWallpaperMap(map);

  try {
    await updateCanvasHeroWallpaper(canvasId, wallpaper);
    await syncCanvasMetaToCloud(canvasId);
  } catch (err) {
    console.error('Failed to persist hero wallpaper:', err);
  }
}

/** Compresses an uploaded image file to a crisp, sync-friendly WebP/JPEG data URL. */
export function compressWallpaperFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_WIDTH / img.width, MAX_IMAGE_HEIGHT / img.height);
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const webp = canvas.toDataURL('image/webp', COMPRESS_QUALITY);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL('image/jpeg', COMPRESS_QUALITY));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

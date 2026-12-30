import { CANVAS_PRESETS, DEFAULT_BACKGROUND, presetById, type CanvasThemePreset } from './canvasTheme';
import { supabase } from './supabaseClient';

const HOME_THEME_STORAGE_KEY = 'mindspace_home_theme_id';
const HOME_THEME_EVENT = 'mindspace-home-theme-change';

export const DEFAULT_HOME_THEME_ID = 'ink';

export function getHomeThemePresets(): CanvasThemePreset[] {
  return CANVAS_PRESETS;
}

export function getSavedHomeThemeId(): string {
  if (typeof window === 'undefined') return DEFAULT_HOME_THEME_ID;
  const saved = window.localStorage.getItem(HOME_THEME_STORAGE_KEY);
  if (saved && presetById(saved)) return saved;
  return DEFAULT_HOME_THEME_ID;
}

export function getHomeThemePreset(id?: string): CanvasThemePreset {
  const resolved = presetById(id || getSavedHomeThemeId());
  if (resolved) return resolved;
  return presetById(DEFAULT_HOME_THEME_ID) ?? CANVAS_PRESETS[0] ?? {
    ...DEFAULT_BACKGROUND,
    id: 'ink',
    name: 'Ink',
    swatch: ['#141414', '#000000'],
  };
}

export function setSavedHomeThemeId(presetId: string, syncToAccount = true): void {
  if (typeof window === 'undefined') return;
  const valid = presetById(presetId) ? presetId : DEFAULT_HOME_THEME_ID;
  window.localStorage.setItem(HOME_THEME_STORAGE_KEY, valid);
  window.dispatchEvent(new CustomEvent<string>(HOME_THEME_EVENT, { detail: valid }));

  if (syncToAccount) {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void supabase.auth.updateUser({ data: { home_theme: valid } });
      }
    });
  }
}

export function hydrateHomeThemeFromUser(remotePresetId: unknown): string {
  if (typeof window === 'undefined') return DEFAULT_HOME_THEME_ID;
  const existingLocal = window.localStorage.getItem(HOME_THEME_STORAGE_KEY);
  if (existingLocal && presetById(existingLocal)) return existingLocal;
  if (typeof remotePresetId === 'string' && presetById(remotePresetId)) {
    window.localStorage.setItem(HOME_THEME_STORAGE_KEY, remotePresetId);
    window.dispatchEvent(new CustomEvent<string>(HOME_THEME_EVENT, { detail: remotePresetId }));
    return remotePresetId;
  }
  return DEFAULT_HOME_THEME_ID;
}

export function subscribeHomeTheme(onChange: (presetId: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const id = (e as CustomEvent<string>).detail || getSavedHomeThemeId();
    onChange(id);
  };
  window.addEventListener(HOME_THEME_EVENT, handler);
  return () => window.removeEventListener(HOME_THEME_EVENT, handler);
}

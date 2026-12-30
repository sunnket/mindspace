'use client';

import React, { useEffect, useId, useState } from 'react';
import {
  getHomeThemePreset,
  getHomeThemePresets,
  getSavedHomeThemeId,
  setSavedHomeThemeId,
  subscribeHomeTheme,
} from '@/lib/homeTheme';
import styles from './HomeThemePicker.module.css';

export default function HomeThemeGrid() {
  const uid = useId().replace(/:/g, '');
  const [activeId, setActiveId] = useState<string>(() => getSavedHomeThemeId());
  const activePreset = getHomeThemePreset(activeId);
  const [tab, setTab] = useState<'dark' | 'light'>(() => (activePreset.dark ? 'dark' : 'light'));

  useEffect(() => {
    return subscribeHomeTheme((nextId) => {
      setActiveId(nextId);
      const nextPreset = getHomeThemePreset(nextId);
      setTab(nextPreset.dark ? 'dark' : 'light');
    });
  }, []);

  const presets = getHomeThemePresets().filter((p) => Boolean(p.dark) === (tab === 'dark'));

  const handleSelect = (presetId: string) => {
    setActiveId(presetId);
    setSavedHomeThemeId(presetId);
  };

  return (
    <div className={styles.gridWrap}>
      <div className={styles.headerRow}>
        <span className={styles.sectionLabel}>Home Theme</span>
        <span className={styles.activeName}>{activePreset.name}</span>
      </div>

      <div className={styles.modeTabs} role="tablist" aria-label="Theme brightness">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dark'}
          onClick={() => setTab('dark')}
          className={`${styles.modeTab} ${tab === 'dark' ? styles.modeTabActive : ''}`}
        >
          Dark
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'light'}
          onClick={() => setTab('light')}
          className={`${styles.modeTab} ${tab === 'light' ? styles.modeTabActive : ''}`}
        >
          Light
        </button>
      </div>

      <div className={styles.swatchGrid}>
        {presets.map((preset) => {
          const isActive = preset.id === activeId;
          const gradId = `home-swatch-${uid}-${preset.id}`;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelect(preset.id)}
              className={`${styles.swatchBtn} ${isActive ? styles.swatchBtnActive : ''}`}
              title={`${preset.name} theme`}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
                <defs>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={preset.swatch[0]} />
                    <stop offset="100%" stopColor={preset.swatch[1]} />
                  </linearGradient>
                </defs>
                <circle cx="8" cy="8" r="7" fill={`url(#${gradId})`} stroke={preset.accent || '#D89A6E'} strokeWidth="1.5" />
              </svg>
              <span className={styles.swatchName}>{preset.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

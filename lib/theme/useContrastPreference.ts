// lib/theme/useContrastPreference.ts
'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { ContrastMode, ThemePalette } from '@/types/archive';

const STORAGE_KEY = 'gvl_diy_contrast';
const PALETTE_STORAGE_KEY = 'gvl_diy_palette';
const DEFAULT_PALETTE: ThemePalette = 'tea-carbon';

const contrastListeners = new Set<() => void>();
const paletteListeners = new Set<() => void>();

function notifyContrastListeners(): void {
  for (const listener of contrastListeners) {
    listener();
  }
}

function notifyPaletteListeners(): void {
  for (const listener of paletteListeners) {
    listener();
  }
}

function subscribeContrast(listener: () => void): () => void {
  contrastListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === STORAGE_KEY) {
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    contrastListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function subscribePalette(listener: () => void): () => void {
  paletteListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === PALETTE_STORAGE_KEY) {
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    paletteListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export function setStoredContrastPreference(next: ContrastMode): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
  }
  notifyContrastListeners();
}

export function setStoredThemePalette(next: ThemePalette): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, next);
    } catch {
      // Ignore storage restrictions
    }
  }
  notifyPaletteListeners();
}

export function useThemePalette(
  defaultPalette: ThemePalette = DEFAULT_PALETTE
): [ThemePalette, () => void, (next: ThemePalette) => void] {
  const getClientSnapshot = useCallback((): ThemePalette => {
    if (typeof window === 'undefined') return defaultPalette;
    try {
      const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY);
      if (saved === 'tea-carbon' || saved === 'obsidian') {
        return saved;
      }
    } catch {
      // Ignore storage restrictions
    }
    return defaultPalette;
  }, [defaultPalette]);

  const getServerSnapshot = useCallback(
    (): ThemePalette => defaultPalette,
    [defaultPalette]
  );

  const palette = useSyncExternalStore(
    subscribePalette,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
  }, [palette]);

  const togglePalette = useCallback(() => {
    const next: ThemePalette =
      palette === 'tea-carbon' ? 'obsidian' : 'tea-carbon';
    setStoredThemePalette(next);
  }, [palette]);

  const setPalette = useCallback((next: ThemePalette) => {
    setStoredThemePalette(next);
  }, []);

  return [palette, togglePalette, setPalette];
}

export function useContrastPreference(
  defaultContrast?: ContrastMode
): [ContrastMode, () => void] {
  const fallback: ContrastMode = defaultContrast === 'light' ? 'light' : 'dark';

  const getClientSnapshot = useCallback((): ContrastMode => {
    if (typeof window === 'undefined') return fallback;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage restrictions
    }
    return fallback;
  }, [fallback]);

  const getServerSnapshot = useCallback((): ContrastMode => fallback, [fallback]);

  const contrast = useSyncExternalStore(
    subscribeContrast,
    getClientSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-palette', 'tea-carbon');
    if (contrast === 'dark') {
      document.documentElement.setAttribute('data-contrast', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.setAttribute('data-contrast', 'light');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
    }
  }, [contrast]);

  const toggleContrast = useCallback(() => {
    const next: ContrastMode = contrast === 'dark' ? 'light' : 'dark';
    setStoredContrastPreference(next);
  }, [contrast]);

  return [contrast, toggleContrast];
}

import { useEffect, useCallback } from 'react';

export type ThemeMode = 'light';

const THEME_STORAGE_KEY = 'bb_theme_mode';

export function applyThemeToDom(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.remove('dark');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', '#f5f0e6');
  }
}

export function useTheme() {
  useEffect(() => {
    applyThemeToDom();
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setTheme = useCallback((_next?: string) => {
    applyThemeToDom();
  }, []);

  const toggleTheme = useCallback(() => {
    applyThemeToDom();
  }, []);

  return {
    theme: 'light' as ThemeMode,
    isDark: false,
    setTheme,
    toggleTheme,
  };
}

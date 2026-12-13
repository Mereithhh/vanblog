import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'auto';
const THEME_KEY = 'vanblog_admin_theme';
const THEME_EVENT = 'vanblog:admin-theme-change';

export function getStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'auto';
  const v = window.localStorage.getItem(THEME_KEY);
  if (v === 'light' || v === 'dark' || v === 'auto') return v;
  return 'auto';
}

export function applyThemeMode(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = mode === 'dark' || (mode === 'auto' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
}

export function setThemeMode(mode: ThemeMode) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(THEME_KEY, mode);
    applyThemeMode(mode);
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { mode } }));
  }
}

export function useAdminTheme() {
  const [mode, setModeState] = useState<ThemeMode>(() => getStoredTheme());

  useEffect(() => {
    applyThemeMode(mode);
    const onEvent = (e: any) => {
      const next = e?.detail?.mode || getStoredTheme();
      setModeState(next);
      applyThemeMode(next);
    };
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMq = () => applyThemeMode(getStoredTheme());
    window.addEventListener(THEME_EVENT, onEvent);
    mq.addEventListener?.('change', onMq);
    return () => {
      window.removeEventListener(THEME_EVENT, onEvent);
      mq.removeEventListener?.('change', onMq);
    };
  }, [mode]);

  return {
    mode,
    setMode: (next: ThemeMode) => {
      setThemeMode(next);
      setModeState(next);
    },
    cycleMode: () => {
      const next: ThemeMode = mode === 'light' ? 'dark' : mode === 'dark' ? 'auto' : 'light';
      setThemeMode(next);
      setModeState(next);
      return next;
    },
  };
}

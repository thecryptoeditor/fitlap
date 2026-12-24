import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { preferenceStorage, type ThemePreference } from '../services/storage/preferences';
import { ACCENTS, DEFAULT_ACCENT, darkColors, lightColors, withAlpha, type AccentName, type ColorPalette } from './colors';
import { radius, shadows, spacing, typography } from './tokens';

export interface Theme {
  dark: boolean;
  colors: ColorPalette;
  /** Two-stop gradient for the active accent (primary buttons, avatars). */
  gradient: readonly [string, string];
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
}

interface ThemeContextValue {
  theme: Theme;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  accent: AccentName;
  setAccent: (a: AccentName) => void;
  /** False until the saved appearance has been read, so the app never flashes the wrong theme. */
  ready: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Follows the iOS appearance by default; the user can force light/dark in Settings (persisted in AsyncStorage). */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [accent, setAccentState] = useState<AccentName>(DEFAULT_ACCENT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([preferenceStorage.getTheme().then(setPreferenceState), preferenceStorage.getAccent().then(setAccentState)])
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const setAccent = useCallback((a: AccentName) => {
    setAccentState(a);
    void preferenceStorage.setAccent(a);
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    void preferenceStorage.setTheme(p);
  }, []);

  const dark = preference === 'system' ? system === 'dark' : preference === 'dark';
  const value = useMemo<ThemeContextValue>(() => {
    const a = ACCENTS[accent];
    const primary = dark ? a.dark : a.light;
    const colors: ColorPalette = { ...(dark ? darkColors : lightColors), primary, primarySoft: withAlpha(primary, dark ? 0.16 : 0.12) };
    return {
      theme: { dark, colors, gradient: a.gradient, spacing, radius, typography, shadows },
      preference,
      setPreference,
      accent,
      setAccent,
      ready,
    };
  }, [dark, accent, preference, setPreference, setAccent, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

export const useTheme = () => useThemeContext().theme;
export const useThemeReady = () => useThemeContext().ready;

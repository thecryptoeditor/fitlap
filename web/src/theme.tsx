import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
const KEY = 'fitlap.theme';
const ACCENT_KEY = 'fitlap.accent';

/** Accent colours, same set and names as the iPhone app. */
export const ACCENTS = {
  orange: { label: 'Ember', gradient: ['#FF7A3D', '#FF3D54'] },
  blue: { label: 'Ocean', gradient: ['#4C8DFF', '#3A4BFF'] },
  green: { label: 'Mint', gradient: ['#1FC88A', '#0E8F6E'] },
  purple: { label: 'Violet', gradient: ['#9B6BFF', '#6A3DF0'] },
  pink: { label: 'Rose', gradient: ['#FF5FA2', '#D6336C'] },
  teal: { label: 'Lagoon', gradient: ['#22C3CC', '#0A7F98'] },
} as const;
export type AccentName = keyof typeof ACCENTS;
const isAccent = (v: unknown): v is AccentName => typeof v === 'string' && v in ACCENTS;

interface ThemeValue {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  setMode: (m: ThemeMode) => void;
  toggle: () => void;
  accent: AccentName;
  setAccent: (a: AccentName) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => (localStorage.getItem(KEY) as ThemeMode | null) ?? 'system');
  const [accent, setAccentState] = useState<AccentName>(() => {
    const saved = localStorage.getItem(ACCENT_KEY);
    return isAccent(saved) ? saved : 'orange';
  });
  const [dark, setDark] = useState(systemDark);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setDark(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const resolved = mode === 'system' ? (dark ? 'dark' : 'light') : mode;
  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  const setMode = useCallback((m: ThemeMode) => {
    localStorage.setItem(KEY, m);
    setModeState(m);
  }, []);
  const setAccent = useCallback((a: AccentName) => {
    localStorage.setItem(ACCENT_KEY, a);
    setAccentState(a);
  }, []);

  return (
    <ThemeContext.Provider value={{ mode, resolved, setMode, toggle: () => setMode(resolved === 'dark' ? 'light' : 'dark'), accent, setAccent }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

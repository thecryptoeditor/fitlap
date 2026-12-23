import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_ACCENT, isAccentName, type AccentName } from '../../theme/colors';

/** Non-sensitive local preferences (AsyncStorage). Tokens live in SecureStore, never here. */
export type ThemePreference = 'system' | 'light' | 'dark';

const KEYS = {
  theme: 'pref.theme',
  accent: 'pref.accent',
  recentSearches: 'pref.recentExerciseSearches',
} as const;

export const preferenceStorage = {
  async getTheme(): Promise<ThemePreference> {
    const v = await AsyncStorage.getItem(KEYS.theme);
    return v === 'light' || v === 'dark' ? v : 'system';
  },
  setTheme: (value: ThemePreference) => AsyncStorage.setItem(KEYS.theme, value),

  async getAccent(): Promise<AccentName> {
    const v = await AsyncStorage.getItem(KEYS.accent);
    return isAccentName(v) ? v : DEFAULT_ACCENT;
  },
  setAccent: (value: AccentName) => AsyncStorage.setItem(KEYS.accent, value),

  async getRecentSearches(): Promise<string[]> {
    try {
      return JSON.parse((await AsyncStorage.getItem(KEYS.recentSearches)) ?? '[]');
    } catch {
      return [];
    }
  },
  async addRecentSearch(term: string) {
    const list = (await preferenceStorage.getRecentSearches()).filter((t) => t.toLowerCase() !== term.toLowerCase());
    await AsyncStorage.setItem(KEYS.recentSearches, JSON.stringify([term, ...list].slice(0, 6)));
  },
  clearRecentSearches: () => AsyncStorage.removeItem(KEYS.recentSearches),
};

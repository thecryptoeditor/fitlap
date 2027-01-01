export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

const KEY = 'fitlap.session';

/**
 * Tokens live in localStorage so a refresh keeps you signed in.
 * Access tokens expire after 15 minutes and refresh tokens rotate on every use.
 */
export const tokenStorage = {
  async get(): Promise<StoredTokens | null> {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as StoredTokens) : null;
    } catch {
      return null;
    }
  },
  async set(tokens: StoredTokens) {
    localStorage.setItem(KEY, JSON.stringify(tokens));
  },
  async clear() {
    localStorage.removeItem(KEY);
  },
};

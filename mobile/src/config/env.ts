import Constants from 'expo-constants';

/**
 * Resolves the API base URL from EXPO_PUBLIC_API_URL (see .env.example).
 * In development only, falls back to the Metro host so a physical device on the same Wi-Fi works
 * without editing config. Nothing is hardcoded for production builds.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split(':')[0];
    if (host) return `http://${host}:4000/api/v1`;
  }
  throw new Error('EXPO_PUBLIC_API_URL is not set. Copy mobile/.env.example to mobile/.env and set it.');
}

const apiUrl = resolveApiUrl();

export const env = {
  apiUrl,
  /** Scheme + host of the API, e.g. http://192.168.1.35:4000. Uploaded files are served from here. */
  apiOrigin: apiUrl.match(/^https?:\/\/[^/]+/)?.[0] ?? apiUrl,
  requestTimeoutMs: 15_000,
};

/** Turns a server path like /uploads/avatars/x.jpg into a full URL on the API host. */
export function mediaUrl(pathOrUrl: string | null | undefined): string | null {
  if (!pathOrUrl) return null;
  return pathOrUrl.startsWith('/') ? `${env.apiOrigin}${pathOrUrl}` : pathOrUrl;
}

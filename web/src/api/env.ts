/** API base URL from VITE_API_URL (see .env.example). Nothing is hardcoded. */
function resolveApiUrl(): string {
  const fromEnv = import.meta.env.VITE_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  throw new Error('VITE_API_URL is not set. Copy web/.env.example to web/.env and set it.');
}

export const env = {
  apiUrl: resolveApiUrl(),
  requestTimeoutMs: 15_000,
};

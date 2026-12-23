import { env } from '../../config/env';
import type { ApiEnvelope, ApiErrorBody, Paginated } from '../../types/api';
import { tokenStorage, type StoredTokens } from '../storage/tokenStorage';

/** Error thrown for any failed request; `code` is the backend's machine-readable code. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { path?: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
  get isNetwork() {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT';
  }
}

type Query = Record<string, string | number | boolean | string[] | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  auth?: boolean;
  formData?: FormData;
}

let sessionExpiredHandler: (() => void) | null = null;
/** AuthContext registers this so a failed refresh logs the user out everywhere. */
export function onSessionExpired(handler: () => void) {
  sessionExpiredHandler = handler;
}

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) params.append(key, value.join(','));
    } else params.append(key, String(value));
  }
  const qs = params.toString();
  return `${env.apiUrl}${path}${qs ? `?${qs}` : ''}`;
}

async function rawFetch(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.requestTimeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new ApiError(0, 'TIMEOUT', 'The server took too long to respond.');
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

async function parse<T>(res: Response): Promise<ApiEnvelope<T>> {
  let json: ApiEnvelope<T> | ApiErrorBody | null = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok || !json || json.success === false) {
    const err = (json as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? `Request failed (${res.status})`, err?.details);
  }
  return json;
}

// Single-flight refresh: concurrent 401s share one refresh request.
let refreshing: Promise<StoredTokens | null> | null = null;

async function refreshTokens(): Promise<StoredTokens | null> {
  if (!refreshing) {
    refreshing = (async () => {
      const current = await tokenStorage.get();
      if (!current) return null;
      try {
        const res = await rawFetch(buildUrl('/auth/refresh'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        const { data } = await parse<StoredTokens>(res);
        await tokenStorage.set(data);
        return data;
      } catch (e) {
        if (e instanceof ApiError && e.isNetwork) throw e; // offline: keep the session
        await tokenStorage.clear();
        return null;
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const { method = 'GET', body, query, auth = true, formData } = opts;

  const send = async (accessToken?: string) => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return rawFetch(buildUrl(path, query), {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  };

  if (!auth) return parse<T>(await send());

  const tokens = await tokenStorage.get();
  let res = await send(tokens?.accessToken);
  if (res.status === 401) {
    const refreshed = await refreshTokens();
    if (!refreshed) {
      sessionExpiredHandler?.();
      throw new ApiError(401, 'SESSION_EXPIRED', 'Your session has expired. Please log in again.');
    }
    res = await send(refreshed.accessToken);
  }
  return parse<T>(res);
}

export const http = {
  get: async <T>(path: string, query?: Query) => (await request<T>(path, { query })).data,
  getPage: async <T>(path: string, query?: Query): Promise<Paginated<T>> => {
    const res = await request<T[]>(path, { query });
    return { items: res.data, meta: res.meta! };
  },
  post: async <T>(path: string, body?: unknown, opts: Omit<RequestOptions, 'body' | 'method'> = {}) =>
    (await request<T>(path, { ...opts, method: 'POST', body })).data,
  patch: async <T>(path: string, body?: unknown) => (await request<T>(path, { method: 'PATCH', body })).data,
  delete: async <T>(path: string, body?: unknown) => (await request<T>(path, { method: 'DELETE', body })).data,
  upload: async <T>(path: string, formData: FormData) => (await request<T>(path, { method: 'POST', formData })).data,
};

/** Converts any thrown value into a user-facing message. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}

import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { qk } from '../hooks/queryKeys';
import { authApi } from '../services/api';
import { onSessionExpired } from '../services/api/client';
import { tokenStorage } from '../services/storage/tokenStorage';
import type { AuthResponse } from '../types/api';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: Status;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Clears the local session without calling the API (e.g. after account deletion). */
  clearSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');

  const clearSession = useCallback(async () => {
    await tokenStorage.clear();
    qc.clear();
    setStatus('signedOut');
  }, [qc]);

  useEffect(() => {
    tokenStorage.get().then((t) => setStatus(t ? 'signedIn' : 'signedOut'));
    onSessionExpired(() => void clearSession());
  }, [clearSession]);

  const establish = useCallback(
    async (res: AuthResponse) => {
      await tokenStorage.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });
      qc.setQueryData(qk.me, res.user);
      setStatus('signedIn');
    },
    [qc],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      signIn: async (email, password) => establish(await authApi.login({ email, password })),
      signUp: async (name, email, password) => establish(await authApi.register({ name, email, password })),
      signOut: async () => {
        const tokens = await tokenStorage.get();
        // Best effort: revoke the refresh token on the server, but always sign out locally.
        if (tokens) await authApi.logout(tokens.refreshToken).catch(() => undefined);
        await clearSession();
      },
      clearSession,
    }),
    [status, establish, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

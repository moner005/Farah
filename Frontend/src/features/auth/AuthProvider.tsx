import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ApiError, apiClient } from '@/api/client';
import type { Account, Credentials, Registration } from '@/api/authContract';
import { SessionContext, type Session } from './session';
import { readSession, saveSession, type SavedSession } from './sessionStorage';

async function verifySession(saved: SavedSession, signal: AbortSignal) {
  const user = await apiClient.getCurrentAccount(saved.accessToken, signal);
  signal.throwIfAborted();
  if (user.status !== 'ACTIVE' || saved.expiresAt <= Date.now()) {
    throw new ApiError('unauthorized', 401);
  }
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readSession);
  const [session, setSession] = useState<Session>(() =>
    initial ? { status: 'loading' } : { status: 'anonymous' },
  );

  const logout = useCallback(() => {
    saveSession(null);
    setSession({ status: 'anonymous' });
  }, []);

  const syncAccount = useCallback((accessToken: string, user: Account) => {
    setSession((current) =>
      current.status === 'authenticated' &&
      current.accessToken === accessToken &&
      current.expiresAt > Date.now() &&
      current.user.id === user.id &&
      user.status === 'ACTIVE'
        ? { ...current, user }
        : current,
    );
  }, []);

  useEffect(() => {
    if (!initial) {
      saveSession(null);
      return;
    }

    const controller = new AbortController();
    verifySession(initial, controller.signal).then(
      (user) => setSession({ status: 'authenticated', user, ...initial }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        saveSession(null);
        setSession(
          error instanceof ApiError && error.kind === 'unauthorized'
            ? { status: 'anonymous' }
            : { status: 'error' },
        );
      },
    );
    return () => controller.abort();
  }, [initial]);

  const expiresAt =
    session.status === 'authenticated' ? session.expiresAt : null;

  useEffect(() => {
    if (expiresAt === null) return;
    const expire = () => {
      if (Date.now() >= expiresAt) logout();
    };
    const timer = window.setTimeout(
      expire,
      Math.max(0, expiresAt - Date.now()),
    );
    window.addEventListener('focus', expire);
    document.addEventListener('visibilitychange', expire);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', expire);
      document.removeEventListener('visibilitychange', expire);
    };
  }, [expiresAt, logout]);

  async function authenticate(
    request: () => ReturnType<typeof apiClient.login>,
    signal: AbortSignal,
  ): Promise<Account> {
    const startedAt = Date.now();
    const response = await request();
    const saved = {
      accessToken: response.accessToken,
      expiresAt: startedAt + response.expiresIn * 1000,
    };
    let user: Account;
    try {
      user = await verifySession(saved, signal);
      if (user.id !== response.user.id) throw new ApiError('invalid-response');
    } catch {
      signal.throwIfAborted();
      throw new Error('session-verification');
    }
    saveSession(saved);
    setSession({ status: 'authenticated', user, ...saved });
    return user;
  }

  return (
    <SessionContext.Provider
      value={{
        session,
        login: (credentials: Credentials, signal: AbortSignal) =>
          authenticate(() => apiClient.login(credentials, signal), signal),
        register: (registration: Registration, signal: AbortSignal) =>
          authenticate(() => apiClient.register(registration, signal), signal),
        logout,
        syncAccount,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, requestJson } from '@/api/transport';
import { useAuth } from '@/features/auth/session';

type RequestOptions = Parameters<typeof requestJson>[2];
type MutationMethod = 'POST' | 'PATCH' | 'PUT';

export function isDashboardForbidden(error: unknown) {
  return error instanceof ApiError && error.kind === 'forbidden';
}

export function useDashboardRequests() {
  const { session, logout } = useAuth();
  const account = session.status === 'authenticated' ? session : null;
  const token = account?.accessToken;
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState<unknown>(null);
  const activeMutation = useRef<AbortController>(null);

  const request = useCallback(
    async <T>(
      path: string,
      decode: (value: unknown) => T | undefined,
      options: RequestOptions,
    ) => {
      if (!token) throw new ApiError('unauthorized', 401);
      try {
        return await requestJson(path, decode, {
          ...options,
          accessToken: token,
        });
      } catch (error) {
        if (
          !options.signal?.aborted &&
          error instanceof ApiError &&
          error.kind === 'unauthorized'
        )
          logout();
        throw error;
      }
    },
    [logout, token],
  );

  useEffect(() => () => activeMutation.current?.abort(), [request]);

  async function mutate(path: string, method: MutationMethod, body: object) {
    if (activeMutation.current) return false;
    const controller = new AbortController();
    activeMutation.current = controller;
    setBusy(true);
    setMutationError(null);
    try {
      await request(
        path,
        (value) =>
          value !== null && typeof value === 'object' && !Array.isArray(value)
            ? value
            : undefined,
        { method, body, signal: controller.signal },
      );
      controller.signal.throwIfAborted();
      setRevision((value) => value + 1);
      return true;
    } catch (error) {
      if (!controller.signal.aborted) setMutationError(error);
      return false;
    } finally {
      activeMutation.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return {
    accountId: account?.user.id,
    request,
    mutate,
    revision,
    busy,
    mutationError,
  };
}

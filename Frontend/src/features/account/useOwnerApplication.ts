import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/api/client';
import {
  hallOwnerApplicationsApi,
  type HallOwnerApplication,
} from '@/api/hallOwnerApplications';
import { ApiError } from '@/api/transport';
import { useAuth } from '@/features/auth/session';
import { useHallResource } from '@/features/halls/useHallResource';

export type OwnerApplicationState =
  | { status: 'guest' | 'loading' | 'forbidden' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: HallOwnerApplication | null };

export function useOwnerApplication(enabled = true) {
  const { session, logout, syncAccount } = useAuth();
  const account = session.status === 'authenticated' ? session.user : null;
  const accountId = account?.id;
  const accessToken =
    session.status === 'authenticated' ? session.accessToken : undefined;
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((current) => current + 1), []);

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!accountId || !accessToken) throw new ApiError('configuration');
      try {
        const { application } = await hallOwnerApplicationsApi.getMine(
          accountId,
          accessToken,
          signal,
        );
        if (application?.status === 'APPROVED') {
          try {
            const verified = await apiClient.getCurrentAccount(
              accessToken,
              signal,
            );
            signal.throwIfAborted();
            if (verified.status !== 'ACTIVE')
              throw new ApiError('unauthorized', 401);
            if (verified.id !== accountId)
              throw new ApiError('invalid-response');
            syncAccount(accessToken, verified);
          } catch (error) {
            if (
              signal.aborted ||
              (error instanceof ApiError && error.kind === 'unauthorized')
            )
              throw error;
            // Keep the decision visible while account verification can be retried.
          }
        }
        return application;
      } catch (error) {
        if (
          !signal.aborted &&
          error instanceof ApiError &&
          error.kind === 'unauthorized'
        )
          logout();
        throw error;
      }
    },
    [accessToken, accountId, logout, syncAccount],
  );
  const resource = useHallResource(
    enabled && accountId && account?.role !== 'SITE_OWNER'
      ? JSON.stringify([accountId, revision])
      : null,
    load,
  );
  const waiting =
    resource.status === 'ready' &&
    (resource.data?.status === 'PENDING' ||
      (resource.data?.status === 'APPROVED' && account?.role === 'CUSTOMER'));

  useEffect(() => {
    if (!waiting) return;
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [refresh, waiting]);

  let state: OwnerApplicationState;
  if (session.status === 'loading' || !enabled) state = { status: 'loading' };
  else if (!account) state = { status: 'guest' };
  else if (account.role === 'SITE_OWNER') state = { status: 'forbidden' };
  else if (
    resource.status === 'error' &&
    resource.error instanceof ApiError &&
    resource.error.kind === 'forbidden'
  )
    state = { status: 'forbidden' };
  else
    state =
      resource.status === 'unavailable' ? { status: 'loading' } : resource;
  return { state, refresh };
}

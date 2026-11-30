import { useCallback } from 'react';
import { useParams } from 'react-router';
import { isReservationId, reservationsApi } from '@/api/reservations';
import { ApiError } from '@/api/transport';
import { useAuth } from '@/features/auth/session';
import { useHallResource } from '@/features/halls/useHallResource';
import {
  ReservationDetailsView,
  ReservationsView,
} from '@/features/reservations/ReservationViews';
import type { ReservationState } from '@/features/reservations/reservationModel';
import { ForbiddenPage } from './RoutePages';

function useReservationResource<T>(
  key: string | null,
  load: (accessToken: string, signal: AbortSignal) => Promise<T>,
): ReservationState<T> {
  const { session, logout } = useAuth();
  const account =
    session.status === 'authenticated' && session.user.role === 'CUSTOMER'
      ? session
      : null;
  const token = account?.accessToken;
  const request = useCallback(
    async (signal: AbortSignal) => {
      if (!token) throw new ApiError('unauthorized');
      try {
        return await load(token, signal);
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
    [token, load, logout],
  );
  const state = useHallResource(
    key && account ? JSON.stringify([account.user.id, key]) : null,
    request,
  );

  if (state.status === 'unavailable') return { status: 'loading' };
  if (state.status === 'error' && state.error instanceof ApiError) {
    if (state.error.kind === 'unauthorized') return { status: 'loading' };
    if (state.error.kind === 'forbidden') return { status: 'forbidden' };
    if (state.error.status === 404) return { status: 'not-found' };
  }
  return state;
}

export function ReservationsPage() {
  // Read on every visit, including the return from a successful checkout.
  const state = useReservationResource('list', reservationsApi.list);
  if (state.status === 'forbidden') return <ForbiddenPage />;
  return <ReservationsView state={state} />;
}

export function ReservationDetailsPage() {
  const { id } = useParams<'id'>();
  const reservationId = isReservationId(id) ? id.toLowerCase() : null;
  const load = useCallback(
    (token: string, signal: AbortSignal) => {
      if (!reservationId) throw new ApiError('configuration');
      return reservationsApi.details(reservationId, token, signal);
    },
    [reservationId],
  );
  const state = useReservationResource(reservationId, load);
  if (state.status === 'forbidden') return <ForbiddenPage />;
  return (
    <ReservationDetailsView
      state={reservationId ? state : { status: 'not-found' }}
    />
  );
}

import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { requestJson } from '@/api/transport';
import { useAuth } from '@/features/auth/session';
import {
  ReservationDetailsView,
  ReservationsView,
} from '@/features/reservations/ReservationViews';
import type {
  ReservationDetails,
  ReservationState,
} from '@/features/reservations/reservationModel';
import { NotFoundPage } from './RoutePages';

function decode(value: unknown): ReservationDetails | undefined {
  if (!value || typeof value !== 'object') return;
  const r = value as Record<string, unknown>;
  if (
    ![
      'id',
      'reference',
      'hallName',
      'eventDate',
      'eventTime',
      'customerName',
      'customerPhone',
    ].every((k) => typeof r[k] === 'string') ||
    !['totalPrice', 'depositAmount', 'remainingBalance'].every(
      (k) => typeof r[k] === 'number',
    ) ||
    !Array.isArray(r.services) ||
    !r.services.every(
      (s) =>
        s &&
        typeof s.id === 'string' &&
        typeof s.name === 'string' &&
        typeof s.price === 'number',
    )
  )
    return;
  return {
    id: r.id as string,
    reference: r.reference as string,
    status: { label: 'مؤكد', tone: 'emerald' },
    hall: { name: r.hallName as string },
    date: r.eventDate as string,
    timeLabel: r.eventTime as string,
    customer: {
      name: r.customerName as string,
      email: '',
      phone: r.customerPhone as string,
    },
    services: r.services.map((s) => ({
      id: s.id,
      name: s.name,
      priceSyp: s.price,
    })),
    totalSyp: r.totalPrice as number,
    paidDepositSyp: r.depositAmount as number,
    balanceSyp: r.remainingBalance as number,
  };
}
function useReservations(id?: string) {
  const { session } = useAuth();
  const token = session.status === 'authenticated' ? session.accessToken : '';
  const [state, setState] = useState<ReservationState<ReservationDetails[]>>({
    status: 'loading',
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    requestJson(
      id ? `reservations/${encodeURIComponent(id)}` : 'reservations',
      (body) => {
        if (id) {
          const item = decode(body);
          return item ? [item] : undefined;
        }
        if (!Array.isArray(body)) return;
        const items = body.map(decode);
        return items.every(Boolean)
          ? (items as ReservationDetails[])
          : undefined;
      },
      { accessToken: token, signal: controller.signal },
    )
      .then((data) => setState({ status: 'ready', data }))
      .catch(() => {
        if (!controller.signal.aborted)
          setState({ status: 'error', retry: () => setAttempt((n) => n + 1) });
      });
    return () => controller.abort();
  }, [id, token, attempt]);
  return state;
}
export function ReservationsPage() {
  return <ReservationsView state={useReservations()} />;
}
export function ReservationDetailsPage() {
  const { id } = useParams<'id'>();
  const state = useReservations(id);
  if (!id) return <NotFoundPage />;
  return (
    <ReservationDetailsView
      state={
        state.status === 'ready'
          ? { status: 'ready', data: state.data[0] ?? null }
          : state
      }
    />
  );
}

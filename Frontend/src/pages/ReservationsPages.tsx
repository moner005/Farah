import { useParams } from 'react-router';
import {
  ReservationDetailsView,
  ReservationsView,
} from '@/features/reservations/ReservationViews';
import { NotFoundPage } from './RoutePages';

const unavailable = { status: 'unavailable' } as const;

export function ReservationsPage() {
  return <ReservationsView state={unavailable} />;
}

export function ReservationDetailsPage() {
  const { id } = useParams<'id'>();
  if (!id) return <NotFoundPage />;

  return <ReservationDetailsView state={unavailable} />;
}

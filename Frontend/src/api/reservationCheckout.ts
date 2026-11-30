import type { ReservationSelection } from './reservationQuote';
import { decodeReservation, type Reservation } from './reservations';
import { requestJson } from './transport';

export type CheckoutOutcome = 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

export type ReservationCheckout = ReservationSelection & {
  quoteVersion: string;
  outcome: CheckoutOutcome;
  customerName: string;
  customerPhone: string;
};

type CheckoutResult =
  | { paymentStatus: 'SUCCEEDED'; reservation: Reservation }
  | { paymentStatus: 'FAILED' | 'CANCELLED'; reservation: null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeCheckout(
  body: unknown,
  input: ReservationCheckout,
): CheckoutResult | undefined {
  if (!isRecord(body) || body.paymentStatus !== input.outcome) return;
  const { paymentStatus } = body;
  if (paymentStatus === 'FAILED' || paymentStatus === 'CANCELLED')
    return body.reservation === null
      ? { paymentStatus, reservation: null }
      : undefined;

  const reservation = decodeReservation(body.reservation);
  if (
    paymentStatus !== 'SUCCEEDED' ||
    !reservation ||
    reservation.hallId !== input.hallId ||
    reservation.eventDate !== input.eventDate ||
    reservation.eventTime !== input.eventTime
  )
    return;

  return { paymentStatus, reservation };
}

export function requestReservationCheckout(
  input: ReservationCheckout,
  idempotencyKey: string,
  accessToken: string,
  signal?: AbortSignal,
) {
  return requestJson(
    'reservations/checkout',
    (body) => decodeCheckout(body, input),
    { method: 'POST', body: input, idempotencyKey, accessToken, signal },
  );
}

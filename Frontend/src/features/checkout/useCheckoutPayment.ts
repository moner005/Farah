import { useEffect, useRef, useState } from 'react';
import { hallsApi } from '@/api/halls';
import {
  requestReservationCheckout,
  type ReservationCheckout,
} from '@/api/reservationCheckout';
import { ApiError } from '@/api/transport';
import type { PaymentState } from './paymentModel';

type Attempt = { key: string; payload: ReservationCheckout };

const activePayments = new Map<
  string,
  ReturnType<typeof requestReservationCheckout>
>();
const storageKey = (customerId: string) => `farah:checkout:${customerId}`;

function readAttempt(customerId: string): Attempt | null {
  try {
    const saved = sessionStorage.getItem(storageKey(customerId));
    if (saved === null) return null;
    const attempt = JSON.parse(saved) as Attempt;
    if (
      typeof attempt?.key === 'string' &&
      attempt.key.length > 0 &&
      attempt.key.length <= 128 &&
      typeof attempt.payload?.hallId === 'string' &&
      typeof attempt.payload.eventDate === 'string' &&
      typeof attempt.payload.eventTime === 'string' &&
      Array.isArray(attempt.payload.serviceIds) &&
      attempt.payload.serviceIds.every((id) => typeof id === 'string') &&
      typeof attempt.payload.quoteVersion === 'string' &&
      typeof attempt.payload.customerName === 'string' &&
      typeof attempt.payload.customerPhone === 'string' &&
      ['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(attempt.payload.outcome)
    )
      return attempt;
  } catch {
    // Unavailable storage is handled before a new checkout is sent.
  }
  return null;
}

export function useCheckoutPayment(
  customerId: string,
  accessToken: string,
  onUnauthorized: () => void,
  onConflict: () => void,
) {
  const [pending, setPending] = useState(() => readAttempt(customerId));
  const [state, setState] = useState<PaymentState>(() =>
    pending ? { status: 'unresolved' } : { status: 'idle' },
  );
  const mounted = useRef(false);
  const submitting = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function settle(next: PaymentState) {
    try {
      sessionStorage.removeItem(storageKey(customerId));
    } catch {
      // A retained attempt can only be replayed under the same key.
    }
    setPending(null);
    setState(next);
  }

  async function send(input: ReservationCheckout | null) {
    if (submitting.current || state.status === 'confirmed') return;
    const prior = readAttempt(customerId);
    const activePayment = activePayments.get(customerId);
    if (!prior && (!input || pending || activePayment)) return;

    let attempt: Attempt;
    if (prior) {
      attempt = prior;
    } else if (input) {
      try {
        attempt = { key: crypto.randomUUID(), payload: input };
        sessionStorage.setItem(storageKey(customerId), JSON.stringify(attempt));
      } catch {
        setState({ status: 'storage-error' });
        return;
      }
    } else {
      return;
    }

    submitting.current = true;
    setPending(attempt);
    setState({ status: 'processing' });
    try {
      const request =
        activePayment ??
        requestReservationCheckout(
          attempt.payload,
          attempt.key,
          accessToken,
          AbortSignal.timeout(25_000),
        ).finally(() => activePayments.delete(customerId));
      activePayments.set(customerId, request);
      const result = await request;
      // Let a later visit replay the saved attempt if the customer left mid-request.
      if (!mounted.current) return;
      if (result.paymentStatus === 'SUCCEEDED') {
        const { reservation } = result;
        settle({
          status: 'confirmed',
          reservation: {
            reservationId: reservation.id,
            reference: reservation.reference,
            hallName: reservation.hallName,
            date: reservation.eventDate,
            timeLabel: reservation.eventTime,
            depositSyp: reservation.depositAmount,
            balanceSyp: reservation.remainingBalance,
          },
        });
        void hallsApi
          .availability(
            reservation.hallId,
            reservation.eventDate.slice(0, 7),
            AbortSignal.timeout(10_000),
          )
          .catch(() => {
            // A failed refresh cannot change a confirmed reservation.
          });
      } else {
        settle({
          status: result.paymentStatus === 'FAILED' ? 'failed' : 'cancelled',
        });
      }
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof ApiError && error.status === 409) {
        settle({ status: 'conflict' });
        onConflict();
      } else if (error instanceof ApiError && error.status === 503) {
        if (prior) setState({ status: 'unavailable' });
        else settle({ status: 'unavailable' });
      } else if (
        !prior &&
        error instanceof ApiError &&
        (error.kind === 'validation' ||
          error.kind === 'forbidden' ||
          error.status === 404)
      ) {
        settle({ status: 'invalid' });
      } else if (error instanceof ApiError && error.kind === 'unauthorized') {
        if (prior) setState({ status: 'unresolved' });
        else settle({ status: 'idle' });
        onUnauthorized();
      } else {
        setState({ status: 'unresolved' });
      }
    } finally {
      submitting.current = false;
    }
  }

  return { state, pending: pending?.payload ?? null, send };
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ApiError, requestJson } from '@/api/transport';
import { getHall, type Hall } from '@/api/halls';
import { useAuth } from '@/features/auth/session';
import { CheckoutView } from '@/features/checkout/CheckoutView';
import {
  readCheckoutSelection,
  type CheckoutEvent,
  type CheckoutQuote,
  type CheckoutState,
  type QuoteSelection,
} from '@/features/checkout/checkoutModel';
import type { SubmitPayment } from '@/features/checkout/paymentModel';

type QuoteResponse = {
  hallName: string;
  basePrice: number;
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  quoteVersion: string;
  services: { id: string; name: string; price: number }[];
};
type Reservation = {
  id: string;
  reference: string;
  hallName: string;
  eventDate: string;
  eventTime: string;
  depositAmount: number;
  remainingBalance: number;
};
function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : undefined;
}
function decodeQuote(value: unknown): QuoteResponse | undefined {
  const v = record(value);
  if (
    !v ||
    typeof v.hallName !== 'string' ||
    typeof v.quoteVersion !== 'string' ||
    !['basePrice', 'totalPrice', 'depositAmount', 'remainingBalance'].every(
      (k) => typeof v[k] === 'number',
    ) ||
    !Array.isArray(v.services) ||
    !v.services.every(
      (s) =>
        s &&
        typeof s.id === 'string' &&
        typeof s.name === 'string' &&
        typeof s.price === 'number',
    )
  )
    return;
  return value as QuoteResponse;
}
function decodePayment(
  value: unknown,
): { paymentStatus: string; reservation: Reservation | null } | undefined {
  const v = record(value);
  if (
    !v ||
    !['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(String(v.paymentStatus))
  )
    return;
  if (v.paymentStatus !== 'SUCCEEDED')
    return v.reservation === null
      ? (value as { paymentStatus: string; reservation: null })
      : undefined;
  const r = record(v.reservation);
  if (
    !r ||
    !['id', 'reference', 'hallName', 'eventDate', 'eventTime'].every(
      (k) => typeof r[k] === 'string',
    ) ||
    !['depositAmount', 'remainingBalance'].every(
      (k) => typeof r[k] === 'number',
    )
  )
    return;
  return value as { paymentStatus: string; reservation: Reservation };
}
export function CheckoutPage() {
  const { session } = useAuth();
  const [search] = useSearchParams();
  const selection = useMemo(() => readCheckoutSelection(search), [search]);
  const [options, setOptions] = useState<QuoteSelection | null>(() =>
    selection ? { ...selection, serviceIds: [] } : null,
  );
  const [hall, setHall] = useState<Hall | null>(null);
  const [quote, setQuote] = useState<CheckoutState<CheckoutQuote>>({
    status: 'loading',
  });
  const [retry, setRetry] = useState(0);
  const attempt = useRef<{ payload: string; key: string } | null>(null);
  const token = session.status === 'authenticated' ? session.accessToken : '';
  useEffect(() => {
    if (!selection) return;
    const controller = new AbortController();
    getHall(selection.hallId, controller.signal)
      .then(setHall)
      .catch(() => {});
    return () => controller.abort();
  }, [selection]);
  useEffect(() => {
    if (!options || !token) return;
    const controller = new AbortController();
    const body = {
      hallId: options.hallId,
      eventDate: options.date,
      eventTime: options.time,
      serviceIds: options.serviceIds,
    };
    requestJson('reservations/quote', decodeQuote, {
      method: 'POST',
      body,
      accessToken: token,
      signal: controller.signal,
    })
      .then((q) =>
        setQuote({
          status: 'ready',
          data: {
            selection: options,
            quoteVersion: q.quoteVersion,
            basePriceSyp: q.basePrice,
            extras: q.services.map((s) => ({
              id: s.id,
              label: s.name,
              priceSyp: s.price,
            })),
            totalSyp: q.totalPrice,
            depositSyp: q.depositAmount,
            balanceSyp: q.remainingBalance,
          },
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setQuote({ status: 'error', retry: () => setRetry((n) => n + 1) });
      });
    return () => controller.abort();
  }, [options, token, retry]);
  if (session.status !== 'authenticated') return null;
  const event: CheckoutState<CheckoutEvent> =
    hall && selection
      ? {
          status: 'ready',
          data: {
            hallId: hall.id,
            hallName: hall.name,
            date: selection.date,
            times: hall.eventTimes.map((t) => ({
              id: t.time,
              label: t.time,
              eligibleServices: hall.services
                .filter(
                  (s) =>
                    (s.type !== 'LUNCH' && s.type !== 'DINNER') ||
                    s.type === t.mealPeriod,
                )
                .map((s) => ({ id: s.id, label: s.name })),
            })),
          },
        }
      : { status: 'loading' };
  const submitPayment: SubmitPayment = async ({ quote: q, contact }) => {
    const body = {
      hallId: q.selection.hallId,
      eventDate: q.selection.date,
      eventTime: q.selection.time,
      serviceIds: q.selection.serviceIds,
      quoteVersion: q.quoteVersion,
      outcome: 'SUCCEEDED',
      customerName: contact.name,
      customerPhone: contact.phone,
    };
    const payload = JSON.stringify(body);
    if (attempt.current && attempt.current.payload !== payload)
      return { status: 'unresolved' };
    attempt.current ??= { payload, key: crypto.randomUUID() };
    const result = await requestJson('reservations/checkout', decodePayment, {
      method: 'POST',
      body,
      accessToken: token,
      idempotencyKey: attempt.current.key,
    }).catch((error: unknown) => {
      if (
        error instanceof ApiError &&
        error.status &&
        error.status >= 400 &&
        error.status < 500
      ) {
        attempt.current = null;
        return error.status === 409 ? 'conflict' : 'rejected';
      }
      throw error;
    });
    if (result === 'conflict') return { status: 'quote-changed' };
    if (result === 'rejected') return { status: 'failed' };
    attempt.current = null;
    if (result.paymentStatus === 'FAILED') return { status: 'failed' };
    if (result.paymentStatus === 'CANCELLED') return { status: 'cancelled' };
    const r = result.reservation;
    if (!r) return { status: 'unresolved' };
    return {
      status: 'confirmed',
      reservation: {
        reservationId: r.id,
        reference: r.reference,
        hallName: r.hallName,
        date: r.eventDate,
        timeLabel: r.eventTime,
        depositSyp: r.depositAmount,
        balanceSyp: r.remainingBalance,
      },
    };
  };
  return (
    <CheckoutView
      key={JSON.stringify([session.user.id, selection])}
      selection={selection}
      contact={session.user}
      eventState={event}
      quoteState={quote}
      onSelectionChange={setOptions}
      submitPayment={submitPayment}
    />
  );
}

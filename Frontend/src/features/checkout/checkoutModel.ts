// UI data supplied by a verified API adapter once the booking contracts exist.
import type { Locale } from '@/i18n/messages';
export type CheckoutSelection = { hallId: string; date: string; time: string };
export type CheckoutContact = { name: string; email: string; phone: string };

type ServiceOption = { id: string; label: string; isMeal: boolean };
type EventTime = {
  id: string;
  label: string;
  eligibleServices: readonly ServiceOption[];
};

export type CheckoutEvent = {
  hallId: string;
  hallName: string;
  date: string;
  times: readonly EventTime[];
};

export type QuoteSelection = CheckoutSelection & {
  serviceIds: readonly string[];
};

export type CheckoutQuote = {
  selection: QuoteSelection;
  basePriceSyp: number;
  extras: readonly { id: string; label: string; priceSyp: number }[];
  totalSyp: number;
  depositSyp: number;
  balanceSyp: number;
  quoteVersion: string;
};

export type CheckoutState<T> =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error'; retry: () => void; conflict?: boolean }
  | { status: 'ready'; data: T };

export function formatSyp(amount: number, locale: Locale = 'ar') {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en', {
    style: 'currency',
    currency: 'SYP',
  }).format(amount);
}

export function formatCheckoutDate(date: string, locale: Locale = 'ar') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const value = new Date(`${date}T00:00:00Z`);
  if (
    !Number.isFinite(value.getTime()) ||
    value.toISOString().slice(0, 10) !== date
  )
    return null;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(value);
}

export function readCheckoutSelection(
  search: URLSearchParams,
): CheckoutSelection | null {
  const hallId = search.get('hallId');
  const date = search.get('date');
  const time = search.get('time');
  return hallId &&
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(hallId) &&
    date &&
    !date.startsWith('0000-') &&
    formatCheckoutDate(date) &&
    time &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
    ? { hallId: hallId.toLowerCase(), date, time }
    : null;
}

export function matchesQuote(quote: CheckoutQuote, selection: QuoteSelection) {
  const quoted = quote.selection;
  return (
    quoted.hallId === selection.hallId &&
    quoted.date === selection.date &&
    quoted.time === selection.time &&
    quoted.serviceIds.length === selection.serviceIds.length &&
    selection.serviceIds.every((id) => quoted.serviceIds.includes(id))
  );
}

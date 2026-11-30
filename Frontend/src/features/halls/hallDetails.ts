// Presentation types. A verified backend adapter must supply these values.
export type LoadState<T> =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error'; retry: () => void; error?: unknown }
  | { status: 'ready'; data: T };

export type StartTime = { id: string; label: string };

export type AvailabilityDay =
  | { status: 'available'; times: readonly StartTime[] }
  | { status: 'booked' | 'blocked' | 'past' };

export type MonthAvailability = Readonly<
  Record<string, AvailabilityDay | undefined>
>;

export type HallDetails = {
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePriceSyp: number;
  photos: readonly { url: string; alt: string }[];
  startTimes: readonly StartTime[];
  services: readonly { id: string; name: string; priceSyp: number }[];
};

export const numbers = new Intl.NumberFormat('ar-SY');
export const syp = new Intl.NumberFormat('ar-SY', {
  style: 'currency',
  currency: 'SYP',
});

const venueDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Damascus',
});

export function dateInLatakia() {
  return venueDate.format();
}

const venueTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Damascus',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function timeInLatakia() {
  return venueTime.format();
}

export function civilDate(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

export function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function initialMonth(today: string, date: string | null) {
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && dateKey(parsed) === date) {
      return `${date.slice(0, 7)}-01`;
    }
  }
  return `${today.slice(0, 7)}-01`;
}

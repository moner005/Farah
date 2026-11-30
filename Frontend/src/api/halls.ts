import { requestJson } from './transport';

const mealPeriods = ['NONE', 'LUNCH', 'DINNER'] as const;
const serviceTypes = [
  'PHOTOGRAPHY',
  'DECOR',
  'LUNCH',
  'DINNER',
  'OTHER',
] as const;
const dayStatuses = ['AVAILABLE', 'BLOCKED', 'BOOKED'] as const;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function member<const T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return values.some((item) => item === value);
}

function integer(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function decodeArray<T>(
  value: unknown,
  decode: (item: unknown) => T | undefined,
) {
  if (!Array.isArray(value)) return;
  const items: T[] = [];
  for (const item of value) {
    const decoded = decode(item);
    if (decoded === undefined) return;
    items.push(decoded);
  }
  return items;
}

function decodeTime(value: unknown) {
  if (!record(value)) return;
  const { time, mealPeriod } = value;
  if (
    typeof time === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) &&
    member(mealPeriods, mealPeriod)
  ) {
    return { time, mealPeriod };
  }
}

function decodeService(value: unknown) {
  if (!record(value)) return;
  const { id, hallId, name, type, price, active } = value;
  if (
    typeof id === 'string' &&
    typeof hallId === 'string' &&
    typeof name === 'string' &&
    member(serviceTypes, type) &&
    integer(price, 0, 100_000_000) &&
    typeof active === 'boolean'
  ) {
    return { id, hallId, name, type, price, active };
  }
}

function decodePhoto(value: unknown) {
  if (typeof value !== 'string' || !/^https?:\/\//.test(value)) return;
  try {
    const url = new URL(value);
    if (url.hostname) return value;
  } catch {
    return;
  }
}

function decodeHall(value: unknown) {
  if (!record(value)) return;
  const {
    id,
    name,
    description,
    location,
    capacity,
    basePrice,
    contactPhone,
    status,
  } = value;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof description !== 'string' ||
    typeof location !== 'string' ||
    typeof contactPhone !== 'string' ||
    status !== 'PUBLISHED' ||
    !integer(capacity, 1, 2_147_483_647) ||
    !integer(basePrice, 1, 100_000_000)
  )
    return;
  const photoUrls = decodeArray(value.photoUrls, decodePhoto);
  const eventTimes = decodeArray(value.eventTimes, decodeTime);
  const services = decodeArray(value.services, decodeService);
  if (photoUrls && eventTimes && services) {
    return {
      id,
      name,
      description,
      location,
      capacity,
      basePrice,
      contactPhone,
      status,
      photoUrls,
      eventTimes,
      services,
    };
  }
}

function decodeDay(value: unknown, month: string) {
  if (!record(value)) return;
  const { date, status } = value;
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !date.startsWith(month + '-') ||
    !member(dayStatuses, status)
  )
    return;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  )
    return;
  return { date, status };
}

export type PublicHall = NonNullable<ReturnType<typeof decodeHall>>;

export const hallsApi = {
  list(query: string, signal?: AbortSignal) {
    return requestJson('halls', (body) => decodeArray(body, decodeHall), {
      signal,
      searchParams: query ? new URLSearchParams({ q: query }) : undefined,
    });
  },

  details(id: string, signal?: AbortSignal) {
    return requestJson(
      `halls/${encodeURIComponent(id)}`,
      (body) => {
        const hall = decodeHall(body);
        return hall?.id === id ? hall : undefined;
      },
      { signal },
    );
  },

  availability(id: string, month: string, signal?: AbortSignal) {
    return requestJson(
      `halls/${encodeURIComponent(id)}/availability`,
      (body) => {
        const days = decodeArray(body, (item) => decodeDay(item, month));
        if (days && new Set(days.map((day) => day.date)).size === days.length)
          return days;
      },
      { searchParams: new URLSearchParams({ month }), signal },
    );
  },
};

import { requestJson } from './transport';

export type Hall = {
  id: string;
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  photoUrls: string[];
  eventTimes: { time: string; mealPeriod: 'NONE' | 'LUNCH' | 'DINNER' }[];
  services: {
    id: string;
    name: string;
    type: string;
    price: number;
    active: boolean;
  }[];
};

function decodeHall(value: unknown): Hall | undefined {
  if (!value || typeof value !== 'object') return;
  const h = value as Record<string, unknown>;
  if (
    typeof h.id !== 'string' ||
    typeof h.name !== 'string' ||
    typeof h.description !== 'string' ||
    typeof h.location !== 'string' ||
    typeof h.capacity !== 'number' ||
    typeof h.basePrice !== 'number' ||
    !Array.isArray(h.photoUrls) ||
    !h.photoUrls.every((x: unknown) => typeof x === 'string') ||
    !Array.isArray(h.eventTimes) ||
    !h.eventTimes.every(
      (x: unknown) =>
        !!x &&
        typeof x === 'object' &&
        typeof (x as Record<string, unknown>).time === 'string' &&
        ['NONE', 'LUNCH', 'DINNER'].includes(
          String((x as Record<string, unknown>).mealPeriod),
        ),
    ) ||
    !Array.isArray(h.services) ||
    !h.services.every(
      (x: unknown) =>
        !!x &&
        typeof x === 'object' &&
        typeof (x as Record<string, unknown>).id === 'string' &&
        typeof (x as Record<string, unknown>).name === 'string' &&
        typeof (x as Record<string, unknown>).type === 'string' &&
        typeof (x as Record<string, unknown>).price === 'number' &&
        typeof (x as Record<string, unknown>).active === 'boolean',
    )
  )
    return;
  return h as Hall;
}
export function getHalls(signal?: AbortSignal) {
  return requestJson(
    'halls',
    (body) => {
      if (!Array.isArray(body)) return;
      const halls = body.map(decodeHall);
      if (halls.some((h) => !h)) return;
      return halls as Hall[];
    },
    { signal },
  );
}
export function getHall(id: string, signal?: AbortSignal) {
  return requestJson(`halls/${encodeURIComponent(id)}`, decodeHall, { signal });
}
export function getAvailability(
  id: string,
  month: string,
  signal?: AbortSignal,
) {
  return requestJson(
    `halls/${encodeURIComponent(id)}/availability`,
    (body) => {
      if (
        !Array.isArray(body) ||
        !body.every(
          (x) =>
            x &&
            typeof x.date === 'string' &&
            ['AVAILABLE', 'BLOCKED', 'BOOKED'].includes(x.status),
        )
      )
        return;
      return body as {
        date: string;
        status: 'AVAILABLE' | 'BLOCKED' | 'BOOKED';
      }[];
    },
    { signal, searchParams: new URLSearchParams({ month }) },
  );
}

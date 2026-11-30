import { requestJson } from './transport';

const serviceTypes = [
  'PHOTOGRAPHY',
  'DECOR',
  'LUNCH',
  'DINNER',
  'OTHER',
] as const;
type ServiceType = (typeof serviceTypes)[number];

type ReservationService = {
  id: string;
  name: string;
  type: ServiceType;
  price: number;
};

export type Reservation = {
  id: string;
  reference: string;
  hallId: string;
  hallName: string;
  customerName: string;
  customerPhone: string;
  eventDate: string;
  eventTime: string;
  status: 'CONFIRMED';
  basePrice: number;
  services: readonly ReservationService[];
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  paymentMethod: 'SHAM_CASH';
  paidAt: string;
};

export function isReservationId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isServiceType(value: unknown): value is ServiceType {
  return serviceTypes.some((type) => type === value);
}

function decodeService(value: unknown): ReservationService | undefined {
  if (!isRecord(value)) return;
  const { id, name, type, price } = value;
  if (
    isReservationId(id) &&
    isText(name) &&
    isServiceType(type) &&
    isAmount(price)
  )
    return { id, name, type, price };
}

export function decodeReservation(value: unknown): Reservation | undefined {
  if (!isRecord(value)) return;
  const {
    id,
    reference,
    hallId,
    hallName,
    customerName,
    customerPhone,
    eventDate,
    eventTime,
    status,
    basePrice,
    services,
    totalPrice,
    depositAmount,
    remainingBalance,
    paymentMethod,
    paidAt,
  } = value;
  if (
    !isReservationId(id) ||
    !isReservationId(hallId) ||
    !isText(reference) ||
    !isText(hallName) ||
    !isText(customerName) ||
    !isText(customerPhone) ||
    !isDate(eventDate) ||
    typeof eventTime !== 'string' ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(eventTime) ||
    status !== 'CONFIRMED' ||
    !isAmount(basePrice) ||
    !isAmount(totalPrice) ||
    !isAmount(depositAmount) ||
    !isAmount(remainingBalance) ||
    paymentMethod !== 'SHAM_CASH' ||
    typeof paidAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      paidAt,
    ) ||
    !Number.isFinite(Date.parse(paidAt)) ||
    !Array.isArray(services)
  )
    return;
  const items: ReservationService[] = [];
  for (const service of services) {
    const item = decodeService(service);
    if (!item) return;
    items.push(item);
  }
  return {
    id,
    reference,
    hallId,
    hallName,
    customerName,
    customerPhone,
    eventDate,
    eventTime,
    status,
    basePrice,
    services: items,
    totalPrice,
    depositAmount,
    remainingBalance,
    paymentMethod,
    paidAt,
  };
}

function decodeList(body: unknown): Reservation[] | undefined {
  if (!Array.isArray(body)) return;
  const reservations: Reservation[] = [];
  for (const item of body) {
    const reservation = decodeReservation(item);
    if (!reservation) return;
    reservations.push(reservation);
  }
  return reservations;
}

export const reservationsApi = {
  list(accessToken: string, signal: AbortSignal) {
    return requestJson('reservations', decodeList, { accessToken, signal });
  },
  details(id: string, accessToken: string, signal: AbortSignal) {
    return requestJson(
      `reservations/${encodeURIComponent(id)}`,
      (body) => {
        const reservation = decodeReservation(body);
        return reservation?.id.toLowerCase() === id ? reservation : undefined;
      },
      { accessToken, signal },
    );
  },
};

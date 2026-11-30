import { decodeReservation } from '@/api/reservations';

export const mealLabels = { NONE: 'بلا وجبة', LUNCH: 'غداء', DINNER: 'عشاء' };
export const serviceLabels = {
  PHOTOGRAPHY: 'تصوير',
  DECOR: 'زينة',
  LUNCH: 'غداء',
  DINNER: 'عشاء',
  OTHER: 'أخرى',
};
export const availabilityLabels = {
  AVAILABLE: 'متاح',
  BLOCKED: 'مغلق',
  BOOKED: 'محجوز',
};
export type MealPeriod = keyof typeof mealLabels;
export type ServiceType = keyof typeof serviceLabels;
export type HallStatus = 'DRAFT' | 'PUBLISHED';
export type EventTime = { time: string; mealPeriod: MealPeriod };
export type HallServiceInput = {
  name: string;
  type: ServiceType;
  price: number;
  active: boolean;
};
export type HallService = HallServiceInput & { id: string };
export type HallFields = {
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  contactPhone: string;
};
export type ManagedHall = HallFields & {
  id: string;
  ownerId?: string;
  status: HallStatus;
  eventTimes: EventTime[];
  photoUrls: string[];
  services: HallService[];
};

export type HallDraft = HallFields & {
  status: HallStatus;
  eventTimes: EventTime[];
  photoUrls: string[];
};

export function hallPatch(
  hall: ManagedHall,
  { eventTimes, ...fields }: HallDraft,
) {
  const savedMeals = new Map(
    hall.eventTimes.map(({ time, mealPeriod }) => [time, mealPeriod]),
  );
  return eventTimes.length !== savedMeals.size ||
    eventTimes.some(
      ({ time, mealPeriod }) => savedMeals.get(time) !== mealPeriod,
    )
    ? { ...fields, eventTimes }
    : fields;
}

export function readHallFields(data: FormData): HallFields {
  return {
    name: String(data.get('name') ?? '').trim(),
    description: String(data.get('description') ?? '').trim(),
    location: String(data.get('location') ?? '').trim(),
    capacity: Number(data.get('capacity')),
    basePrice: Number(data.get('basePrice')),
    contactPhone: String(data.get('contactPhone') ?? '').trim(),
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function listed<T>(
  value: unknown,
  decode: (item: unknown) => T | undefined,
): T[] | undefined {
  if (!Array.isArray(value)) return;
  const result: T[] = [];
  for (const item of value) {
    const decoded = decode(item);
    if (decoded === undefined) return;
    result.push(decoded);
  }
  return result;
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function keyOf<T extends object>(
  value: unknown,
  values: T,
): value is Extract<keyof T, string> {
  return typeof value === 'string' && Object.hasOwn(values, value);
}

export function isPhotoUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch {
    return false;
  }
}

function decodeEventTime(value: unknown): EventTime | undefined {
  if (!record(value)) return;
  const { time, mealPeriod } = value;
  if (
    typeof time === 'string' &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) &&
    keyOf(mealPeriod, mealLabels)
  )
    return { time, mealPeriod };
}

function decodeService(value: unknown): HallService | undefined {
  if (!record(value)) return;
  const { id, name, type, price, active } = value;
  if (
    typeof id === 'string' &&
    typeof name === 'string' &&
    keyOf(type, serviceLabels) &&
    integer(price) &&
    typeof active === 'boolean'
  )
    return { id, name, type, price, active };
}

function decodeHall(value: unknown): ManagedHall | undefined {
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
  const eventTimes = listed(value.eventTimes, decodeEventTime);
  const photoUrls = listed(value.photoUrls, (entry) =>
    isPhotoUrl(entry) ? entry : undefined,
  );
  const services = listed(value.services, decodeService);
  if (
    typeof id === 'string' &&
    typeof name === 'string' &&
    typeof description === 'string' &&
    typeof location === 'string' &&
    integer(capacity) &&
    integer(basePrice) &&
    typeof contactPhone === 'string' &&
    (status === 'DRAFT' || status === 'PUBLISHED') &&
    eventTimes &&
    photoUrls &&
    services
  )
    return {
      id,
      ownerId: typeof value.ownerId === 'string' ? value.ownerId : undefined,
      name,
      description,
      location,
      capacity,
      basePrice,
      contactPhone,
      status,
      eventTimes,
      photoUrls,
      services,
    };
}

export const decodeManagedHalls = (value: unknown) => listed(value, decodeHall);
export const decodeBookings = (value: unknown) =>
  listed(value, decodeReservation);

export function decodeHallReport(
  value: unknown,
  hallId: string,
  month: string,
) {
  if (!record(value)) return;
  const { bookingCount, depositsCollected, outstandingBalance } = value;
  if (
    value.hallId === hallId &&
    value.month === month &&
    integer(bookingCount) &&
    integer(depositsCollected) &&
    integer(outstandingBalance)
  )
    return { bookingCount, depositsCollected, outstandingBalance };
}

export function decodeOwnerAvailability(value: unknown, month: string) {
  return listed(value, (item) => {
    if (!record(item)) return;
    const { date, status } = item;
    if (
      typeof date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      date.startsWith(month + '-') &&
      keyOf(status, availabilityLabels)
    )
      return { date, status };
  });
}

import { requestJson } from './transport';

export type ReservationSelection = {
  hallId: string;
  eventDate: string;
  eventTime: string;
  serviceIds: readonly string[];
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function amount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function decodeQuote(value: unknown, selection: ReservationSelection) {
  if (!record(value)) return;
  const {
    hallId,
    hallName,
    eventDate,
    eventTime,
    basePrice,
    services,
    totalPrice,
    depositAmount,
    remainingBalance,
    quoteVersion,
  } = value;
  if (
    hallId !== selection.hallId ||
    typeof hallName !== 'string' ||
    eventDate !== selection.eventDate ||
    eventTime !== selection.eventTime ||
    !amount(basePrice) ||
    !amount(totalPrice) ||
    !amount(depositAmount) ||
    !amount(remainingBalance) ||
    typeof quoteVersion !== 'string' ||
    !quoteVersion.trim() ||
    quoteVersion.length > 64 ||
    !Array.isArray(services) ||
    services.length !== selection.serviceIds.length
  )
    return;

  const expected = new Set(selection.serviceIds);
  const items: { id: string; name: string; price: number }[] = [];
  for (const line of services) {
    if (
      !record(line) ||
      typeof line.id !== 'string' ||
      !expected.delete(line.id) ||
      typeof line.name !== 'string' ||
      !amount(line.price)
    )
      return;
    items.push({ id: line.id, name: line.name, price: line.price });
  }
  return {
    hallId,
    hallName,
    eventDate,
    eventTime,
    basePrice,
    services: items,
    totalPrice,
    depositAmount,
    remainingBalance,
    quoteVersion,
  };
}

export function requestReservationQuote(
  selection: ReservationSelection,
  accessToken: string,
  signal?: AbortSignal,
) {
  return requestJson(
    'reservations/quote',
    (body) => decodeQuote(body, selection),
    {
      method: 'POST',
      body: selection,
      accessToken,
      signal,
    },
  );
}

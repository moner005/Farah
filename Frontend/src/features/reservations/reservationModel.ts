export type ReservationState<T> =
  | { status: 'loading' }
  | { status: 'forbidden' }
  | { status: 'not-found' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: T };

export const paymentDateFormat = new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Damascus',
});

import type { CheckoutContact, CheckoutQuote } from './checkoutModel';

// View data and outcomes for a future verified payment adapter. These are not API schemas.
export type ConfirmedReservation = {
  reservationId: string;
  reference: string;
  hallName: string;
  date: string;
  timeLabel: string;
  depositSyp: number;
  balanceSyp: number;
};

export type PaymentOutcome =
  | { status: 'confirmed'; reservation: ConfirmedReservation }
  | {
      status:
        | 'failed'
        | 'cancelled'
        | 'availability-conflict'
        | 'quote-changed'
        | 'unresolved';
    };

export type PaymentState = { status: 'idle' | 'processing' } | PaymentOutcome;

export type SubmitPayment = (input: {
  method: 'sham-cash';
  quote: CheckoutQuote;
  contact: CheckoutContact;
}) => Promise<PaymentOutcome>;

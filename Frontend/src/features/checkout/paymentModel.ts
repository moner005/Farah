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
        | 'conflict'
        | 'unavailable'
        | 'invalid'
        | 'storage-error'
        | 'unresolved';
    };

export type PaymentState = { status: 'idle' | 'processing' } | PaymentOutcome;

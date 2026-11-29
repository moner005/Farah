// Presentation data mapped by a verified reservation adapter when the read contracts exist.
export type ReservationState<T> =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: T };

export type ReservationStatus = {
  label: string;
  tone?: 'emerald' | 'gold' | 'neutral' | 'danger';
};

export type Reservation = {
  id: string;
  reference: string;
  status: ReservationStatus;
  hall: {
    name: string;
    location?: string;
    photo?: { url: string; alt: string };
  };
  date: string;
  timeLabel: string;
};

export type ReservationDetails = Reservation & {
  customer: { name: string; email: string; phone: string };
  services: readonly { id: string; name: string; priceSyp: number }[];
  totalSyp: number;
  paidDepositSyp: number;
  balanceSyp: number;
};

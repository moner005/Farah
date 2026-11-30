import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Account } from '@/api/authContract';
import { hallsApi } from '@/api/halls';
import { useAuth } from '@/features/auth/session';
import { CheckoutView } from '@/features/checkout/CheckoutView';
import {
  readCheckoutSelection,
  type CheckoutEvent,
  type CheckoutSelection,
} from '@/features/checkout/checkoutModel';
import { dateInLatakia, timeInLatakia } from '@/features/halls/hallDetails';
import { useHallResource } from '@/features/halls/useHallResource';
import { ForbiddenPage } from './RoutePages';

export function CheckoutPage() {
  const { session } = useAuth();
  const [search] = useSearchParams();
  const selection = readCheckoutSelection(search);
  if (session.status !== 'authenticated') return null;
  if (session.user.role !== 'CUSTOMER') return <ForbiddenPage />;

  return (
    <CustomerCheckout
      key={JSON.stringify([session.user.id, selection])}
      selection={selection}
      contact={session.user}
      accessToken={session.accessToken}
    />
  );
}

function CustomerCheckout({
  selection,
  contact,
  accessToken,
}: {
  selection: CheckoutSelection | null;
  contact: Account;
  accessToken: string;
}) {
  const { logout } = useAuth();
  const [revision, setRevision] = useState(0);
  const { hallId, date } = selection ?? {};
  const load = useCallback(
    async (signal: AbortSignal): Promise<CheckoutEvent> => {
      if (!hallId || !date) throw new Error('Missing checkout selection');
      const [hall, days] = await Promise.all([
        hallsApi.details(hallId, signal),
        hallsApi.availability(hallId, date.slice(0, 7), signal),
      ]);
      const today = dateInLatakia();
      const now = timeInLatakia();
      const available =
        date >= today &&
        days.some((day) => day.date === date && day.status === 'AVAILABLE');
      const times = available
        ? hall.eventTimes
            .filter(({ time }) => date !== today || time > now)
            .map(({ time, mealPeriod }) => ({
              id: time,
              label: time,
              eligibleServices: hall.services.flatMap(
                ({ id, name, active, type }) => {
                  const isMeal = type === 'LUNCH' || type === 'DINNER';
                  return active && (!isMeal || type === mealPeriod)
                    ? [{ id, label: name, isMeal }]
                    : [];
                },
              ),
            }))
        : [];
      return { hallId, hallName: hall.name, date, times };
    },
    [hallId, date],
  );
  const eventState = useHallResource(
    hallId && date ? JSON.stringify([hallId, date, revision]) : null,
    load,
  );
  const refreshAvailability = () => setRevision((current) => current + 1);

  return (
    <CheckoutView
      selection={selection}
      contact={contact}
      eventState={eventState}
      accessToken={accessToken}
      customerId={contact.id}
      onUnauthorized={logout}
      refreshAvailability={refreshAvailability}
    />
  );
}

import { useCallback, useState } from 'react';
import { requestReservationQuote } from '@/api/reservationQuote';
import { ApiError } from '@/api/transport';
import { useHallResource } from '@/features/halls/useHallResource';
import type {
  CheckoutQuote,
  CheckoutState,
  QuoteSelection,
} from './checkoutModel';

export function useCheckoutQuote(
  selection: QuoteSelection | null,
  accessToken: string,
  onUnauthorized: () => void,
  refreshAvailability: () => void,
) {
  const [revision, setRevision] = useState(0);
  const { hallId, date, time } = selection ?? {};
  const servicesKey = selection
    ? [...selection.serviceIds].sort().join(',')
    : '';
  const load = useCallback(
    async (signal: AbortSignal): Promise<CheckoutQuote> => {
      if (!hallId || !date || !time) throw new ApiError('configuration');
      const serviceIds = servicesKey ? servicesKey.split(',') : [];
      try {
        const quote = await requestReservationQuote(
          { hallId, eventDate: date, eventTime: time, serviceIds },
          accessToken,
          signal,
        );
        return {
          selection: { hallId, date, time, serviceIds },
          basePriceSyp: quote.basePrice,
          extras: quote.services.map(({ id, name, price }) => ({
            id,
            label: name,
            priceSyp: price,
          })),
          totalSyp: quote.totalPrice,
          depositSyp: quote.depositAmount,
          balanceSyp: quote.remainingBalance,
          quoteVersion: quote.quoteVersion,
        };
      } catch (error) {
        if (
          !signal.aborted &&
          error instanceof ApiError &&
          error.kind === 'unauthorized'
        )
          onUnauthorized();
        throw error;
      }
    },
    [hallId, date, time, servicesKey, accessToken, onUnauthorized],
  );
  const resource = useHallResource(
    selection
      ? JSON.stringify([hallId, date, time, servicesKey, revision])
      : null,
    load,
  );
  const refresh = () => setRevision((current) => current + 1);
  const state: CheckoutState<CheckoutQuote> =
    resource.status === 'error'
      ? {
          status: 'error',
          conflict:
            resource.error instanceof ApiError && resource.error.status === 409,
          retry: () => {
            refresh();
            if (
              resource.error instanceof ApiError &&
              resource.error.status === 409
            )
              refreshAvailability();
          },
        }
      : resource;

  return { state, refresh };
}

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { getAvailability, getHall, type Hall } from '@/api/halls';
import { HallDetailsView } from '@/features/halls/HallDetailsView';
import {
  dateInLatakia,
  initialMonth,
  type LoadState,
  type MonthAvailability,
} from '@/features/halls/hallDetails';
import { NotFoundPage } from './RoutePages';

export function HallDetailsPage() {
  const { hallId } = useParams<'hallId'>();
  const [search] = useSearchParams();
  const [hall, setHall] = useState<Hall | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [month, setMonth] = useState(() =>
    initialMonth(dateInLatakia(), search.get('date')),
  );
  const [availability, setAvailability] = useState<
    Record<string, LoadState<MonthAvailability>>
  >({});
  useEffect(() => {
    if (!hallId) return;
    const controller = new AbortController();
    getHall(hallId, controller.signal)
      .then(setHall)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [hallId, attempt]);
  useEffect(() => {
    if (!hallId || !hall) return;
    const controller = new AbortController();
    getAvailability(hallId, month.slice(0, 7), controller.signal)
      .then((days) => {
        const times = hall.eventTimes.map((slot) => ({
          id: slot.time,
          label: slot.time,
        }));
        const mapped: MonthAvailability = Object.fromEntries(
          days.map((day) => [
            day.date,
            day.status === 'AVAILABLE'
              ? { status: 'available', times }
              : { status: day.status === 'BOOKED' ? 'booked' : 'blocked' },
          ]),
        );
        setAvailability((old) => ({
          ...old,
          [month]: { status: 'ready', data: mapped },
        }));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setAvailability((old) => ({
            ...old,
            [month]: { status: 'error', retry: () => setAttempt((x) => x + 1) },
          }));
      });
    return () => controller.abort();
  }, [hallId, hall, month, attempt]);
  if (!hallId) return <NotFoundPage />;
  const details: Parameters<typeof HallDetailsView>[0]['details'] = error
    ? {
        status: 'error',
        retry: () => {
          setError(false);
          setAttempt((x) => x + 1);
        },
      }
    : hall
      ? {
          status: 'ready',
          data: {
            name: hall.name,
            description: hall.description,
            location: hall.location,
            capacity: hall.capacity,
            basePriceSyp: hall.basePrice,
            photos: hall.photoUrls.map((url) => ({ url, alt: hall.name })),
            services: hall.services.map((service) => ({
              id: service.id,
              name: service.name,
              priceSyp: service.price,
            })),
          },
        }
      : { status: 'loading' };
  return (
    <HallDetailsView
      key={hallId}
      hallId={hallId}
      details={details}
      availability={availability}
      onMonthChange={setMonth}
    />
  );
}

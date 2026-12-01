import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  Users,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Button,
  Card,
  ErrorState,
  LoadingSpinner,
  Skeleton,
} from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import { useLocale } from '@/i18n/useLocale';
import { formatCurrency, formatNumber } from '@/i18n/messages';
import { hallsApi } from '@/api/halls';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { HallGallery } from './HallGallery';
import {
  dateInLatakia,
  initialMonth,
  timeInLatakia,
  type HallDetails,
  type LoadState,
  type MonthAvailability,
} from './hallDetails';
import './hallDetails.css';
import { useHallResource } from './useHallResource';

type Props = {
  hallId: string;
  details: LoadState<HallDetails | null>;
};

export function HallDetailsView({ hallId, details }: Props) {
  const { locale, copy } = useLocale();
  const text = copy.details;
  const today = dateInLatakia();
  const [search, setSearch] = useSearchParams();
  const [selectedTime, setSelectedTime] = useState(() => search.get('time'));
  const [requestedDate, setRequestedDate] = useState(() => search.get('date'));
  const [browsedMonth, setBrowsedMonth] = useState(() =>
    initialMonth(today, requestedDate),
  );
  const month = requestedDate
    ? initialMonth(today, requestedDate)
    : browsedMonth;
  const { session } = useAuth();
  const dateLabel = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  const hall = details.status === 'ready' ? details.data : null;
  const loadDays = useCallback(
    (signal: AbortSignal) =>
      hallsApi.availability(hallId, month.slice(0, 7), signal),
    [hallId, month],
  );
  const availability = useHallResource(hall ? month : null, loadDays);
  const now = timeInLatakia();
  const calendar: LoadState<MonthAvailability> =
    availability.status === 'ready'
      ? {
          status: 'ready',
          data: Object.fromEntries(
            availability.data.map(({ date, status }) => [
              date,
              status === 'AVAILABLE'
                ? {
                    status: 'available',
                    times:
                      hall?.startTimes.filter(
                        ({ id }) => date !== today || id > now,
                      ) ?? [],
                  }
                : { status: status === 'BOOKED' ? 'booked' : 'blocked' },
            ]),
          ),
        }
      : availability;
  const day =
    requestedDate &&
    requestedDate >= today &&
    requestedDate.startsWith(month.slice(0, 7) + '-') &&
    calendar.status === 'ready'
      ? calendar.data[requestedDate]
      : undefined;
  const date = day?.status === 'available' ? requestedDate : null;
  const times = day?.status === 'available' ? day.times : [];
  const time = times.find((slot) => slot.id === selectedTime);
  const canProceed =
    session.status === 'anonymous' || session.status === 'authenticated';
  const bookingTo =
    hall && date && time && canProceed
      ? {
          pathname: '/checkout',
          search: '?' + new URLSearchParams({ hallId, date, time: time.id }),
        }
      : null;

  function select(date: string | null, time?: string) {
    setRequestedDate(date);
    setSelectedTime(time ?? null);
    const next = new URLSearchParams(search);
    if (date) next.set('date', date);
    else next.delete('date');
    if (time !== undefined) next.set('time', time);
    else next.delete('time');
    setSearch(next, { replace: true, preventScrollReset: true });
  }

  function changeMonth(next: string) {
    setBrowsedMonth(next);
    if (requestedDate || selectedTime) select(null);
  }

  return (
    <div className="hall-details space-y-7 sm:space-y-10">
      <Link
        to="/halls"
        className="text-action inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        {locale === 'ar' ? (
          <ArrowLeft aria-hidden="true" className="size-4 rotate-180" />
        ) : (
          <ArrowLeft aria-hidden="true" className="size-4" />
        )}
        {text.back}
      </Link>

      <header className="hall-details-banner bg-midnight text-ivory relative isolate overflow-hidden rounded-card px-card py-9 sm:py-14">
        <div className="bg-gold-champagne mb-5 h-px w-16" aria-hidden="true" />
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-6xl">
          {hall ? <bdi>{hall.name}</bdi> : text.title}
        </h1>
        {hall && (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            <p className="flex items-center gap-2">
              <MapPin
                aria-hidden="true"
                className="text-gold-champagne size-5"
              />
              <bdi>{hall.location}</bdi>
            </p>
            <p className="flex items-center gap-2">
              <Users
                aria-hidden="true"
                className="text-gold-champagne size-5"
              />
              {text.capacity}: {formatNumber(hall.capacity, locale)}{' '}
              {text.guest}
            </p>
          </div>
        )}
      </header>

      {details.status === 'loading' && (
        <div className="space-y-3">
          <LoadingSpinner label={text.loading} className="text-action" />
          <Skeleton className="aspect-[16/7]" />
        </div>
      )}
      {details.status === 'error' && (
        <ErrorState
          title={text.error}
          action={
            <Button variant="outline" onClick={details.retry}>
              {text.retry}
            </Button>
          }
        />
      )}
      {details.status === 'unavailable' && (
        <p className="border-gold/40 bg-surface text-muted rounded-control border px-4 py-3">
          {text.unavailable}
        </p>
      )}
      {details.status === 'ready' && !hall && (
        <p className="border-gold/40 bg-surface text-muted rounded-control border px-4 py-3">
          {text.notFound}
        </p>
      )}

      {hall && (
        <div className="scroll-reveal">
          <HallGallery photos={hall.photos} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.46fr)] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-6">
          {hall && (
            <>
              <section className="scroll-reveal border-border bg-surface rounded-card border p-card">
                <h2 className="text-heading text-3xl font-bold">
                  {text.about}
                </h2>
                <p className="text-muted mt-3 leading-8 whitespace-pre-line">
                  <bdi>{hall.description}</bdi>
                </p>
              </section>
              <section className="scroll-reveal border-border bg-surface rounded-card border p-card">
                <h2 className="text-heading text-3xl font-bold">
                  {text.services}
                </h2>
                {hall.services.length ? (
                  <dl className="divide-border mt-3 divide-y">
                    {hall.services.map((service) => (
                      <div
                        key={service.id}
                        className="flex flex-wrap justify-between gap-x-5 gap-y-1 py-3"
                      >
                        <dt>
                          <bdi>{service.name}</bdi>
                        </dt>
                        <dd className="text-action font-bold">
                          <bdi>{formatCurrency(service.priceSyp, locale)}</bdi>
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-muted mt-3">{text.noServices}</p>
                )}
              </section>
            </>
          )}
          <div className="scroll-reveal">
            <AvailabilityCalendar
              month={month}
              today={today}
              state={calendar}
              selectedDate={date}
              onMonthChange={changeMonth}
              onSelect={(day) => {
                if (day !== date) select(day);
              }}
            />
          </div>
          {date && (
            <fieldset className="border-gold/40 bg-surface rounded-card border p-card">
              <legend className="text-heading px-2 text-xl font-bold">
                {text.startTimes}
              </legend>
              {times.length ? (
                <div className="flex flex-wrap gap-2">
                  {times.map((slot) => (
                    <label
                      key={slot.id}
                      className="border-border text-action has-[:checked]:border-action has-[:checked]:bg-action/10 flex min-h-11 cursor-pointer items-center gap-2 rounded-control border px-3 font-bold"
                    >
                      <input
                        type="radio"
                        name="event-start-time"
                        checked={time?.id === slot.id}
                        onChange={() => select(date, slot.id)}
                        className="accent-action size-4"
                      />
                      <bdi>{slot.label}</bdi>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-muted">{text.noStartTimes}</p>
              )}
            </fieldset>
          )}
        </div>
        <aside
          aria-labelledby="hall-booking-title"
          className="lg:sticky lg:top-24"
        >
          <Card variant="elevated">
            <div className="flex items-center gap-3">
              <CalendarDays
                aria-hidden="true"
                className="text-gold-dark size-6"
              />
              <h2
                id="hall-booking-title"
                className="text-heading text-3xl font-bold"
              >
                {text.bookingSummary}
              </h2>
            </div>
            <dl className="text-muted border-border my-4 space-y-3 border-y py-4">
              <div className="flex justify-between gap-3">
                <dt>{text.basePrice}</dt>
                <dd className="text-heading text-end font-bold">
                  {hall ? (
                    <bdi>{formatCurrency(hall.basePriceSyp, locale)}</bdi>
                  ) : (
                    text.unavailableValue
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{text.date}</dt>
                <dd className="text-heading text-end font-bold">
                  {date
                    ? dateLabel.format(new Date(`${date}T00:00:00Z`))
                    : text.noDate}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>{text.startTime}</dt>
                <dd className="text-heading text-end font-bold">
                  {time ? <bdi>{time.label}</bdi> : text.noDate}
                </dd>
              </div>
            </dl>
            {bookingTo ? (
              <Link
                to={bookingTo}
                className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control px-4 font-bold transition-colors"
              >
                {text.book}{' '}
                {locale === 'ar' ? (
                  <ArrowLeft aria-hidden="true" className="size-4" />
                ) : (
                  <ArrowRight aria-hidden="true" className="size-4" />
                )}
              </Link>
            ) : (
              <Button disabled fullWidth className="min-h-12">
                {text.book}
              </Button>
            )}
            <p className="text-muted mt-3 text-sm leading-6">
              {calendar.status !== 'ready'
                ? text.availabilityPending
                : !date || !time
                  ? text.chooseDateTime
                  : !canProceed
                    ? text.loginUnavailable
                    : session.status === 'anonymous'
                      ? text.loginRequired
                      : text.recheck}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

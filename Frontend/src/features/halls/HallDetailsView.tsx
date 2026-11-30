import { ArrowLeft, CalendarDays, MapPin, Users } from 'lucide-react';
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
import { hallsApi } from '@/api/halls';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { HallGallery } from './HallGallery';
import {
  dateInLatakia,
  initialMonth,
  numbers,
  syp,
  timeInLatakia,
  type HallDetails,
  type LoadState,
  type MonthAvailability,
} from './hallDetails';
import './hallDetails.css';
import { useHallResource } from './useHallResource';

const dateLabel = new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

type Props = {
  hallId: string;
  details: LoadState<HallDetails | null>;
};

export function HallDetailsView({ hallId, details }: Props) {
  const today = dateInLatakia();
  const [search, setSearch] = useSearchParams();
  const [selectedTime, setSelectedTime] = useState(() => search.get('time'));
  const requestedDate = search.get('date');
  const [browsedMonth, setBrowsedMonth] = useState(() =>
    initialMonth(today, requestedDate),
  );
  const month = requestedDate
    ? initialMonth(today, requestedDate)
    : browsedMonth;
  const { session } = useAuth();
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
    if (search.has('date') || search.has('time')) select(null);
  }

  return (
    <div className="hall-details space-y-7 sm:space-y-10">
      <Link
        to="/halls"
        className="text-navy inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4 rotate-180" /> العودة
        إلى القاعات
      </Link>

      <header className="hall-details-banner bg-midnight text-ivory relative isolate overflow-hidden rounded-card px-card py-9 sm:py-14">
        <div className="bg-gold-champagne mb-5 h-px w-16" aria-hidden="true" />
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-6xl">
          {hall?.name ?? 'تفاصيل القاعة'}
        </h1>
        {hall && (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            <p className="flex items-center gap-2">
              <MapPin
                aria-hidden="true"
                className="text-gold-champagne size-5"
              />
              {hall.location}
            </p>
            <p className="flex items-center gap-2">
              <Users
                aria-hidden="true"
                className="text-gold-champagne size-5"
              />
              السعة: {numbers.format(hall.capacity)} ضيف
            </p>
          </div>
        )}
      </header>

      {details.status === 'loading' && (
        <div className="space-y-3">
          <LoadingSpinner
            label="جارٍ تحميل تفاصيل القاعة"
            className="text-navy"
          />
          <Skeleton className="aspect-[16/7]" />
        </div>
      )}
      {details.status === 'error' && (
        <ErrorState
          title="تعذّر تحميل تفاصيل القاعة"
          action={
            <Button variant="outline" onClick={details.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      )}
      {details.status === 'unavailable' && (
        <p className="border-gold/40 bg-surface text-muted rounded-control border px-4 py-3">
          تفاصيل القاعة غير متاحة حالياً.
        </p>
      )}
      {details.status === 'ready' && !hall && (
        <p className="border-gold/40 bg-surface text-muted rounded-control border px-4 py-3">
          لم يتم العثور على القاعة.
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
                <h2 className="text-midnight text-3xl font-bold">عن القاعة</h2>
                <p className="text-muted mt-3 leading-8 whitespace-pre-line">
                  {hall.description}
                </p>
              </section>
              <section className="scroll-reveal border-border bg-surface rounded-card border p-card">
                <h2 className="text-midnight text-3xl font-bold">
                  الخدمات الإضافية
                </h2>
                {hall.services.length ? (
                  <dl className="divide-border mt-3 divide-y">
                    {hall.services.map((service) => (
                      <div
                        key={service.id}
                        className="flex flex-wrap justify-between gap-x-5 gap-y-1 py-3"
                      >
                        <dt>{service.name}</dt>
                        <dd className="text-navy font-bold">
                          <bdi>{syp.format(service.priceSyp)}</bdi>
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-muted mt-3">
                    لا توجد خدمات إضافية منشورة.
                  </p>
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
              <legend className="text-midnight px-2 text-xl font-bold">
                أوقات بدء المناسبة
              </legend>
              {times.length ? (
                <div className="flex flex-wrap gap-2">
                  {times.map((slot) => (
                    <label
                      key={slot.id}
                      className="border-border text-navy has-[:checked]:border-navy has-[:checked]:bg-navy/10 flex min-h-11 cursor-pointer items-center gap-2 rounded-control border px-3 font-bold"
                    >
                      <input
                        type="radio"
                        name="event-start-time"
                        checked={time?.id === slot.id}
                        onChange={() => select(date, slot.id)}
                        className="accent-navy size-4"
                      />
                      <bdi>{slot.label}</bdi>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-muted">
                  لا توجد أوقات بدء منشورة لهذا اليوم.
                </p>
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
                className="text-midnight text-3xl font-bold"
              >
                ملخص الحجز
              </h2>
            </div>
            <dl className="text-muted border-border my-4 space-y-3 border-y py-4">
              <div className="flex justify-between gap-3">
                <dt>السعر الأساسي</dt>
                <dd className="text-midnight text-end font-bold">
                  {hall ? (
                    <bdi>{syp.format(hall.basePriceSyp)}</bdi>
                  ) : (
                    'غير متاح'
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>التاريخ</dt>
                <dd className="text-midnight text-end font-bold">
                  {date
                    ? dateLabel.format(new Date(`${date}T00:00:00Z`))
                    : 'لم يُحدّد'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt>وقت البدء</dt>
                <dd className="text-midnight text-end font-bold">
                  {time ? <bdi>{time.label}</bdi> : 'لم يُحدّد'}
                </dd>
              </div>
            </dl>
            {bookingTo ? (
              <Link
                to={bookingTo}
                className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control px-4 font-bold transition-colors"
              >
                احجز القاعة <ArrowLeft aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <Button disabled fullWidth className="min-h-12">
                احجز القاعة
              </Button>
            )}
            <p className="text-muted mt-3 text-sm leading-6">
              {calendar.status !== 'ready'
                ? 'يلزم تأكيد التوافر قبل الحجز.'
                : !date || !time
                  ? 'اختر تاريخاً ووقت بدء متاحين.'
                  : !canProceed
                    ? 'تسجيل الدخول غير متاح حالياً.'
                    : session.status === 'anonymous'
                      ? 'سيُطلب منك تسجيل الدخول للمتابعة.'
                      : 'يُعاد التحقق من التوافر قبل تأكيد الحجز.'}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

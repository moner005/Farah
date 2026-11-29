import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Clock,
  MapPin,
  ReceiptText,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  Skeleton,
} from '@/components/ui';
import {
  formatCheckoutDate,
  formatSyp,
} from '@/features/checkout/checkoutModel';
import type {
  Reservation,
  ReservationDetails,
  ReservationState,
} from './reservationModel';
import './reservations.css';

function ReservationBanner({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="reservation-banner bg-emerald-dark text-ivory relative isolate overflow-hidden rounded-dialog px-card py-10 sm:px-10 sm:py-14">
      <span aria-hidden="true" className="bg-gold-light mb-5 block h-px w-14" />
      <h1 className="text-4xl leading-tight font-bold text-balance sm:text-6xl">
        {title}
      </h1>
      {children && (
        <p className="text-ivory/90 mt-4 max-w-lg leading-7">{children}</p>
      )}
    </header>
  );
}

function HallPhoto({
  hall,
  className = '',
}: {
  hall: Reservation['hall'];
  className?: string;
}) {
  return (
    <div
      className={`bg-emerald-dark text-gold-light relative grid place-items-center overflow-hidden ${className}`}
    >
      {hall.photo ? (
        <img
          src={hall.photo.url}
          alt={hall.photo.alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
        />
      ) : (
        <span
          className="border-gold-light/35 grid size-11 place-items-center rounded-full border"
          aria-hidden="true"
        >
          <Camera className="size-5" />
        </span>
      )}
    </div>
  );
}

function ReservationCard({ reservation }: { reservation: Reservation }) {
  const { hall, status, date, timeLabel, reference } = reservation;
  return (
    <article className="reservation-reveal group border-gold/30 bg-surface hover:border-gold/75 hover:shadow-lift focus-within:shadow-lift overflow-hidden rounded-card border transition-[border-color,box-shadow] duration-(--motion-base)">
      <HallPhoto hall={hall} className="aspect-[16/9]" />
      <div className="p-card">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-emerald-dark min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
            {hall.name}
          </h2>
          <Badge variant={status.tone}>{status.label}</Badge>
        </div>
        <dl className="text-muted space-y-2.5 text-sm">
          <div className="flex gap-2">
            <dt>
              <CalendarDays
                aria-hidden="true"
                className="text-gold-dark size-4"
              />
              <span className="sr-only">تاريخ المناسبة</span>
            </dt>
            <dd>{formatCheckoutDate(date) ?? date}</dd>
          </div>
          <div className="flex gap-2">
            <dt>
              <Clock aria-hidden="true" className="text-gold-dark size-4" />
              <span className="sr-only">وقت البدء</span>
            </dt>
            <dd>
              <bdi>{timeLabel}</bdi>
            </dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt>مرجع الحجز</dt>
            <dd className="text-emerald-dark font-bold wrap-anywhere">
              <bdi>{reference}</bdi>
            </dd>
          </div>
        </dl>
        <div className="border-gold/30 mt-5 border-t pt-3">
          <Link
            to={`/reservations/${encodeURIComponent(reservation.id)}`}
            className="reservation-link text-emerald inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
          >
            تفاصيل الحجز<span className="sr-only">: {hall.name}</span>
            <ArrowLeft aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

function BrowseHallsLink() {
  return (
    <Link
      to="/halls"
      className="reservation-link text-emerald hover:bg-emerald/5 border-emerald/45 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-bold transition-colors"
    >
      تصفّح القاعات <ArrowLeft aria-hidden="true" className="size-4" />
    </Link>
  );
}

function StatePanel({
  status,
  details,
}: {
  status: 'unavailable' | 'loading' | 'empty';
  details?: boolean;
}) {
  if (status === 'loading') {
    return (
      <Card variant="outlined" className="reservation-reveal">
        <LoadingSpinner
          className="text-emerald mb-4"
          label={details ? 'جارٍ تحميل تفاصيل الحجز' : 'جارٍ تحميل الحجوزات'}
        />
        <Skeleton aria-hidden="true" className="h-24" />
      </Card>
    );
  }

  const title =
    status === 'unavailable'
      ? details
        ? 'عرض تفاصيل الحجز غير متاح حالياً'
        : 'عرض الحجوزات غير متاح حالياً'
      : details
        ? 'لم يتم العثور على الحجز'
        : 'لا توجد حجوزات بعد';
  return (
    <EmptyState
      title={title}
      icon={
        <ReceiptText aria-hidden="true" className="text-gold-dark size-6" />
      }
      action={!details && status === 'empty' ? <BrowseHallsLink /> : undefined}
      className="reservation-reveal border-gold/35"
    />
  );
}

export function ReservationsView({
  state,
}: {
  state: ReservationState<readonly Reservation[]>;
}) {
  return (
    <div className="space-y-7 sm:space-y-9">
      <ReservationBanner title="حجوزاتي">
        اطّلع على مواعيد مناسباتك وتفاصيل حجوزاتك.
      </ReservationBanner>
      {state.status === 'error' ? (
        <ErrorState
          title="تعذّر تحميل الحجوزات"
          action={
            <Button variant="outline" onClick={state.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      ) : state.status === 'ready' && state.data.length ? (
        <div
          className="reservation-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="الحجوزات"
        >
          {state.data.map((reservation) => (
            <ReservationCard key={reservation.id} reservation={reservation} />
          ))}
        </div>
      ) : (
        <StatePanel
          status={state.status === 'ready' ? 'empty' : state.status}
        />
      )}
    </div>
  );
}

const detailCardClasses = 'reservation-reveal border-gold/35 min-w-0';

export function ReservationDetailsView({
  state,
}: {
  state: ReservationState<ReservationDetails | null>;
}) {
  const reservation = state.status === 'ready' ? state.data : null;
  return (
    <div className="space-y-7 sm:space-y-9">
      <Link
        to="/reservations"
        className="text-emerald inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
        العودة إلى حجوزاتي
      </Link>
      <ReservationBanner title="تفاصيل الحجز" />

      {!reservation &&
        (state.status === 'error' ? (
          <ErrorState
            title="تعذّر تحميل تفاصيل الحجز"
            action={
              <Button variant="outline" onClick={state.retry}>
                إعادة المحاولة
              </Button>
            }
          />
        ) : (
          <StatePanel
            status={state.status === 'ready' ? 'empty' : state.status}
            details
          />
        ))}

      {reservation && (
        <div className="reservation-details grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.48fr)]">
          <div className="min-w-0 space-y-5">
            <Card
              variant="outlined"
              padding="none"
              className={`${detailCardClasses} group overflow-hidden`}
            >
              <HallPhoto hall={reservation.hall} className="aspect-[16/8]" />
              <div className="p-card">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-emerald-dark min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
                    {reservation.hall.name}
                  </h2>
                  <Badge variant={reservation.status.tone}>
                    {reservation.status.label}
                  </Badge>
                </div>
                {reservation.hall.location && (
                  <p className="text-muted mb-4 flex items-start gap-2">
                    <MapPin
                      aria-hidden="true"
                      className="text-gold-dark mt-0.5 size-4 shrink-0"
                    />
                    {reservation.hall.location}
                  </p>
                )}
                <dl className="reservation-lines text-muted space-y-2.5">
                  <div>
                    <dt>مرجع الحجز</dt>
                    <dd>
                      <bdi>{reservation.reference}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>تاريخ المناسبة</dt>
                    <dd>
                      {formatCheckoutDate(reservation.date) ?? reservation.date}
                    </dd>
                  </div>
                  <div>
                    <dt>وقت البدء</dt>
                    <dd>
                      <bdi>{reservation.timeLabel}</bdi>
                    </dd>
                  </div>
                </dl>
              </div>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-emerald-dark mb-4 text-3xl font-bold">
                بيانات العميل
              </h2>
              <dl className="reservation-lines text-muted space-y-2.5">
                <div>
                  <dt>الاسم الكامل</dt>
                  <dd>{reservation.customer.name}</dd>
                </div>
                <div>
                  <dt>البريد الإلكتروني</dt>
                  <dd>
                    <bdi>{reservation.customer.email}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>رقم الهاتف</dt>
                  <dd>
                    <bdi>{reservation.customer.phone}</bdi>
                  </dd>
                </div>
              </dl>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-emerald-dark mb-4 text-3xl font-bold">
                الخدمات المختارة
              </h2>
              {reservation.services.length ? (
                <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                  {reservation.services.map((service) => (
                    <div key={service.id}>
                      <dt>{service.name}</dt>
                      <dd>
                        <bdi>{formatSyp(service.priceSyp)}</bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-muted">لا توجد خدمات مختارة لهذا الحجز.</p>
              )}
            </Card>
          </div>
          <aside
            aria-labelledby="reservation-cost-title"
            className="lg:sticky lg:top-24"
          >
            <Card variant="elevated" className={detailCardClasses}>
              <h2
                id="reservation-cost-title"
                className="text-emerald-dark mb-4 flex items-center gap-2 text-3xl font-bold"
              >
                <ReceiptText
                  aria-hidden="true"
                  className="text-gold-dark size-6 shrink-0"
                />{' '}
                المبالغ المستحقة
              </h2>
              <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                <div>
                  <dt>إجمالي الحجز</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.totalSyp)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>العربون المدفوع</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.paidDepositSyp)}</bdi>
                  </dd>
                </div>
                <div className="text-emerald-dark font-bold">
                  <dt>المبلغ المتبقي</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.balanceSyp)}</bdi>
                  </dd>
                </div>
              </dl>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}

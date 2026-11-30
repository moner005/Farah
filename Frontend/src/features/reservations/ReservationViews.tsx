import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  ReceiptText,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Reservation } from '@/api/reservations';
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
import { paymentDateFormat, type ReservationState } from './reservationModel';
import './reservations.css';

function ReservationBanner({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="reservation-banner bg-midnight text-ivory relative isolate overflow-hidden rounded-dialog px-card py-10 sm:px-10 sm:py-14">
      <span
        aria-hidden="true"
        className="bg-gold-champagne mb-5 block h-px w-14"
      />
      <h1 className="text-4xl leading-tight font-bold text-balance sm:text-6xl">
        {title}
      </h1>
      {children && (
        <p className="text-ivory/90 mt-4 max-w-lg leading-7">{children}</p>
      )}
    </header>
  );
}

function ReservationCover({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`reservation-cover bg-midnight text-gold-champagne relative grid place-items-center overflow-hidden ${className}`}
    >
      <span className="border-gold-champagne/45 bg-midnight relative grid size-12 place-items-center rounded-full border motion-safe:transition-transform motion-safe:group-hover:scale-110">
        <CalendarDays className="size-5" />
      </span>
    </div>
  );
}

function ReservationCard({ reservation }: { reservation: Reservation }) {
  const { hallName, eventDate, eventTime, reference } = reservation;
  return (
    <article className="scroll-reveal group border-gold/30 bg-surface hover:border-gold/75 hover:shadow-lift focus-within:shadow-lift overflow-hidden rounded-card border transition-[border-color,box-shadow] duration-(--motion-base)">
      <ReservationCover className="h-24" />
      <div className="p-card">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-midnight min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
            {hallName}
          </h2>
          <Badge variant="success">مؤكّد</Badge>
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
            <dd>{formatCheckoutDate(eventDate) ?? eventDate}</dd>
          </div>
          <div className="flex gap-2">
            <dt>
              <Clock aria-hidden="true" className="text-gold-dark size-4" />
              <span className="sr-only">وقت البدء</span>
            </dt>
            <dd>
              <bdi>{eventTime}</bdi>
            </dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt>مرجع الحجز</dt>
            <dd className="text-midnight font-bold wrap-anywhere">
              <bdi>{reference}</bdi>
            </dd>
          </div>
        </dl>
        <div className="border-gold/30 mt-5 border-t pt-3">
          <Link
            to={`/reservations/${encodeURIComponent(reservation.id)}`}
            className="reservation-link text-navy inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
          >
            تفاصيل الحجز<span className="sr-only">: {hallName}</span>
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
      className="reservation-link text-navy hover:bg-navy/5 border-navy/45 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-bold transition-colors"
    >
      تصفّح القاعات <ArrowLeft aria-hidden="true" className="size-4" />
    </Link>
  );
}

function StatePanel({
  status,
  details,
}: {
  status: 'not-found' | 'loading' | 'empty';
  details?: boolean;
}) {
  if (status === 'loading') {
    return (
      <Card variant="outlined" className="scroll-reveal">
        <LoadingSpinner
          className="text-navy mb-4"
          label={details ? 'جارٍ تحميل تفاصيل الحجز' : 'جارٍ تحميل الحجوزات'}
        />
        <Skeleton aria-hidden="true" className="h-24" />
      </Card>
    );
  }

  const title =
    status === 'not-found'
      ? details
        ? 'لم يتم العثور على الحجز'
        : 'تعذّر العثور على قائمة الحجوزات'
      : 'لا توجد حجوزات بعد';
  return (
    <EmptyState
      title={title}
      icon={
        <ReceiptText aria-hidden="true" className="text-gold-dark size-6" />
      }
      action={status === 'empty' ? <BrowseHallsLink /> : undefined}
      className="scroll-reveal border-gold/35"
    />
  );
}

export function ReservationsView({
  state,
}: {
  state: Exclude<
    ReservationState<readonly Reservation[]>,
    { status: 'forbidden' }
  >;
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

const detailCardClasses = 'scroll-reveal border-gold/35 min-w-0';

export function ReservationDetailsView({
  state,
}: {
  state: Exclude<ReservationState<Reservation>, { status: 'forbidden' }>;
}) {
  const reservation = state.status === 'ready' ? state.data : null;
  return (
    <div className="space-y-7 sm:space-y-9">
      <Link
        to="/reservations"
        className="text-navy inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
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
          state.status !== 'ready' && (
            <StatePanel status={state.status} details />
          )
        ))}

      {reservation && (
        <div className="reservation-details grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.48fr)]">
          <div className="min-w-0 space-y-5">
            <Card
              variant="outlined"
              padding="none"
              className={`${detailCardClasses} group overflow-hidden`}
            >
              <ReservationCover className="h-28 sm:h-36" />
              <div className="p-card">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-midnight min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
                    {reservation.hallName}
                  </h2>
                  <Badge variant="success">مؤكّد</Badge>
                </div>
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
                      {formatCheckoutDate(reservation.eventDate) ??
                        reservation.eventDate}
                    </dd>
                  </div>
                  <div>
                    <dt>وقت البدء</dt>
                    <dd>
                      <bdi>{reservation.eventTime}</bdi>
                    </dd>
                  </div>
                </dl>
              </div>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-midnight mb-4 text-3xl font-bold">
                بيانات العميل
              </h2>
              <dl className="reservation-lines text-muted space-y-2.5">
                <div>
                  <dt>الاسم الكامل</dt>
                  <dd>{reservation.customerName}</dd>
                </div>
                <div>
                  <dt>رقم الهاتف</dt>
                  <dd>
                    <bdi>{reservation.customerPhone}</bdi>
                  </dd>
                </div>
              </dl>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-midnight mb-4 text-3xl font-bold">
                الخدمات المختارة
              </h2>
              {reservation.services.length ? (
                <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                  {reservation.services.map((service) => (
                    <div key={service.id}>
                      <dt>{service.name}</dt>
                      <dd>
                        <bdi>{formatSyp(service.price)}</bdi>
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
                className="text-midnight mb-4 flex items-center gap-2 text-3xl font-bold"
              >
                <ReceiptText
                  aria-hidden="true"
                  className="text-gold-dark size-6 shrink-0"
                />{' '}
                تفاصيل الدفع
              </h2>
              <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                <div>
                  <dt>السعر الأساسي للقاعة</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.basePrice)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>إجمالي الحجز</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.totalPrice)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>العربون المدفوع</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.depositAmount)}</bdi>
                  </dd>
                </div>
                <div className="text-midnight font-bold">
                  <dt>المبلغ المتبقي</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.remainingBalance)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>طريقة الدفع</dt>
                  <dd>شام كاش</dd>
                </div>
                <div>
                  <dt>وقت الدفع بتوقيت اللاذقية</dt>
                  <dd>
                    <time dateTime={reservation.paidAt}>
                      {paymentDateFormat.format(new Date(reservation.paidAt))}
                    </time>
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

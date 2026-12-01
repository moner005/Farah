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
import { useLocale } from '@/i18n/useLocale';
import { type ReservationState } from './reservationModel';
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
  const { locale, copy } = useLocale();
  const text = copy.reservations;
  const { hallName, eventDate, eventTime, reference } = reservation;
  return (
    <article className="scroll-reveal group border-gold/30 bg-surface hover:border-gold/75 hover:shadow-lift focus-within:shadow-lift overflow-hidden rounded-card border transition-[border-color,box-shadow] duration-(--motion-base)">
      <ReservationCover className="h-24" />
      <div className="p-card">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-heading min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
            <bdi>{hallName}</bdi>
          </h2>
          <Badge variant="success">{text.confirmed}</Badge>
        </div>
        <dl className="text-muted space-y-2.5 text-sm">
          <div className="flex gap-2">
            <dt>
              <CalendarDays
                aria-hidden="true"
                className="text-gold-dark size-4"
              />
              <span className="sr-only">{text.eventDate}</span>
            </dt>
            <dd>{formatCheckoutDate(eventDate, locale) ?? eventDate}</dd>
          </div>
          <div className="flex gap-2">
            <dt>
              <Clock aria-hidden="true" className="text-gold-dark size-4" />
              <span className="sr-only">{text.startTime}</span>
            </dt>
            <dd>
              <bdi>{eventTime}</bdi>
            </dd>
          </div>
          <div className="flex flex-wrap gap-2">
            <dt>{text.reference}</dt>
            <dd className="text-heading font-bold wrap-anywhere">
              <bdi>{reference}</bdi>
            </dd>
          </div>
        </dl>
        <div className="border-gold/30 mt-5 border-t pt-3">
          <Link
            to={`/reservations/${encodeURIComponent(reservation.id)}`}
            className="reservation-link text-action inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
          >
            {text.details}
            <span className="sr-only">
              : <bdi>{hallName}</bdi>
            </span>
            {locale === 'ar' ? (
              <ArrowLeft aria-hidden="true" className="size-4" />
            ) : (
              <ArrowRight aria-hidden="true" className="size-4" />
            )}
          </Link>
        </div>
      </div>
    </article>
  );
}

function BrowseHallsLink() {
  const { locale, copy } = useLocale();
  return (
    <Link
      to="/halls"
      className="reservation-link text-action hover:bg-action/5 border-action/45 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-bold transition-colors"
    >
      {copy.reservations.browseHalls}
      {locale === 'ar' ? (
        <ArrowLeft aria-hidden="true" className="size-4" />
      ) : (
        <ArrowRight aria-hidden="true" className="size-4" />
      )}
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
  const { copy } = useLocale();
  const text = copy.reservations;
  if (status === 'loading') {
    return (
      <Card variant="outlined" className="scroll-reveal">
        <LoadingSpinner
          className="text-action mb-4"
          label={details ? text.loadingDetails : text.loadingList}
        />
        <Skeleton aria-hidden="true" className="h-24" />
      </Card>
    );
  }

  const title =
    status === 'not-found'
      ? details
        ? text.notFound
        : text.listUnavailable
      : text.empty;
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
  const { copy } = useLocale();
  const text = copy.reservations;
  return (
    <div className="space-y-7 sm:space-y-9">
      <ReservationBanner title={text.title}>{text.intro}</ReservationBanner>
      {state.status === 'error' ? (
        <ErrorState
          title={text.loadError}
          action={
            <Button variant="outline" onClick={state.retry}>
              {text.retry}
            </Button>
          }
        />
      ) : state.status === 'ready' && state.data.length ? (
        <div
          className="reservation-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          aria-label={text.list}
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
  const { locale, copy } = useLocale();
  const text = copy.reservations;
  const paidAtFormat = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-SY' : 'en',
    {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Damascus',
    },
  );
  const reservation = state.status === 'ready' ? state.data : null;
  return (
    <div className="space-y-7 sm:space-y-9">
      <Link
        to="/reservations"
        className="text-action inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
      >
        {locale === 'ar' ? (
          <ArrowRight aria-hidden="true" className="size-4" />
        ) : (
          <ArrowLeft aria-hidden="true" className="size-4" />
        )}
        {text.back}
      </Link>
      <ReservationBanner title={text.details} />

      {!reservation &&
        (state.status === 'error' ? (
          <ErrorState
            title={text.loadDetailsError}
            action={
              <Button variant="outline" onClick={state.retry}>
                {text.retry}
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
                  <h2 className="text-heading min-w-0 text-3xl leading-tight font-bold wrap-anywhere">
                    <bdi>{reservation.hallName}</bdi>
                  </h2>
                  <Badge variant="success">{text.confirmed}</Badge>
                </div>
                <dl className="reservation-lines text-muted space-y-2.5">
                  <div>
                    <dt>{text.reference}</dt>
                    <dd>
                      <bdi>{reservation.reference}</bdi>
                    </dd>
                  </div>
                  <div>
                    <dt>{text.eventDateLabel}</dt>
                    <dd>
                      {formatCheckoutDate(reservation.eventDate, locale) ??
                        reservation.eventDate}
                    </dd>
                  </div>
                  <div>
                    <dt>{text.startTime}</dt>
                    <dd>
                      <bdi>{reservation.eventTime}</bdi>
                    </dd>
                  </div>
                </dl>
              </div>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-heading mb-4 text-3xl font-bold">
                {text.customer}
              </h2>
              <dl className="reservation-lines text-muted space-y-2.5">
                <div>
                  <dt>{text.fullName}</dt>
                  <dd>
                    <bdi>{reservation.customerName}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{text.phone}</dt>
                  <dd>
                    <bdi>{reservation.customerPhone}</bdi>
                  </dd>
                </div>
              </dl>
            </Card>
            <Card variant="outlined" className={detailCardClasses}>
              <h2 className="text-heading mb-4 text-3xl font-bold">
                {text.chosenServices}
              </h2>
              {reservation.services.length ? (
                <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                  {reservation.services.map((service) => (
                    <div key={service.id}>
                      <dt>
                        <bdi>{service.name}</bdi>
                      </dt>
                      <dd>
                        <bdi>{formatSyp(service.price, locale)}</bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-muted">{text.noServices}</p>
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
                className="text-heading mb-4 flex items-center gap-2 text-3xl font-bold"
              >
                <ReceiptText
                  aria-hidden="true"
                  className="text-gold-dark size-6 shrink-0"
                />{' '}
                {text.paymentDetails}
              </h2>
              <dl className="reservation-lines divide-border divide-y [&>div]:py-2.5">
                <div>
                  <dt>{text.hallBasePrice}</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.basePrice, locale)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{text.total}</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.totalPrice, locale)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{text.depositPaid}</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.depositAmount, locale)}</bdi>
                  </dd>
                </div>
                <div className="text-heading font-bold">
                  <dt>{text.balance}</dt>
                  <dd>
                    <bdi>{formatSyp(reservation.remainingBalance, locale)}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{text.paymentMethod}</dt>
                  <dd>{text.shamCash}</dd>
                </div>
                <div>
                  <dt>{text.paidAt}</dt>
                  <dd>
                    <time dateTime={reservation.paidAt}>
                      {paidAtFormat.format(new Date(reservation.paidAt))}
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

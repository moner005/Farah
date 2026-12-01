import { ArrowLeft, ArrowRight, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui';
import { BookingCelebration } from './BookingCelebration';
import { formatCheckoutDate, formatSyp } from './checkoutModel';
import type { ConfirmedReservation } from './paymentModel';
import { useLocale } from '@/i18n/useLocale';

export function BookingConfirmation({
  reservation,
}: {
  reservation: ConfirmedReservation;
}) {
  const { locale, copy } = useLocale();
  const text = copy.checkout;
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby="booking-confirmation-title"
      className="mx-auto max-w-3xl"
    >
      <Card variant="elevated" padding="none" className="overflow-hidden">
        <header className="checkout-payment-banner bg-midnight text-ivory relative isolate overflow-hidden px-card py-9 sm:py-12">
          <BookingCelebration />
          <CircleCheck
            aria-hidden="true"
            className="booking-confirmation-icon text-gold-champagne mb-4 size-9"
          />
          <h1
            ref={title}
            tabIndex={-1}
            id="booking-confirmation-title"
            className="text-4xl font-bold sm:text-5xl"
          >
            {text.confirmed}
          </h1>
        </header>
        <div className="p-card">
          <dl className="checkout-amounts divide-border divide-y [&>div]:py-3">
            <div>
              <dt>{text.reference}</dt>
              <dd className="text-heading font-bold">
                <bdi className="booking-reference-value">
                  {reservation.reference}
                </bdi>
              </dd>
            </div>
            <div>
              <dt>{text.hallLabel}</dt>
              <dd>
                <bdi>{reservation.hallName}</bdi>
              </dd>
            </div>
            <div>
              <dt>{text.dateLabel}</dt>
              <dd>
                {formatCheckoutDate(reservation.date, locale) ??
                  reservation.date}
              </dd>
            </div>
            <div>
              <dt>{text.startTimeLabel}</dt>
              <dd>
                <bdi>{reservation.timeLabel}</bdi>
              </dd>
            </div>
            <div>
              <dt>{text.depositPaid}</dt>
              <dd>
                <bdi>{formatSyp(reservation.depositSyp, locale)}</bdi>
              </dd>
            </div>
            <div>
              <dt>{text.balance}</dt>
              <dd>
                <bdi>{formatSyp(reservation.balanceSyp, locale)}</bdi>
              </dd>
            </div>
          </dl>
          <p className="text-muted mt-4 text-sm">{text.noRealPayment}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to={`/reservations/${encodeURIComponent(reservation.reservationId)}`}
              className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne inline-flex min-h-12 items-center justify-center gap-3 rounded-control px-5 font-bold transition-colors"
            >
              {text.reservationDetails}{' '}
              {locale === 'ar' ? (
                <ArrowLeft aria-hidden="true" className="size-4" />
              ) : (
                <ArrowRight aria-hidden="true" className="size-4" />
              )}
            </Link>
            <Link
              to="/reservations"
              className="text-action inline-flex min-h-12 items-center px-3 font-bold underline-offset-4 hover:underline"
            >
              {text.myReservations}
            </Link>
          </div>
        </div>
      </Card>
    </section>
  );
}

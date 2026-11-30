import { ArrowLeft, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui';
import { BookingCelebration } from './BookingCelebration';
import { formatCheckoutDate, formatSyp } from './checkoutModel';
import type { ConfirmedReservation } from './paymentModel';

export function BookingConfirmation({
  reservation,
}: {
  reservation: ConfirmedReservation;
}) {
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
            تم تأكيد حجزك
          </h1>
        </header>
        <div className="p-card">
          <dl className="checkout-amounts divide-border divide-y [&>div]:py-3">
            <div>
              <dt>مرجع الحجز</dt>
              <dd className="text-midnight font-bold">
                <bdi className="booking-reference-value">
                  {reservation.reference}
                </bdi>
              </dd>
            </div>
            <div>
              <dt>القاعة</dt>
              <dd>{reservation.hallName}</dd>
            </div>
            <div>
              <dt>التاريخ</dt>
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
            <div>
              <dt>العربون المدفوع</dt>
              <dd>
                <bdi>{formatSyp(reservation.depositSyp)}</bdi>
              </dd>
            </div>
            <div>
              <dt>المبلغ المتبقي</dt>
              <dd>
                <bdi>{formatSyp(reservation.balanceSyp)}</bdi>
              </dd>
            </div>
          </dl>
          <p className="text-muted mt-4 text-sm">لم يُخصم أي مبلغ حقيقي.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to={`/reservations/${encodeURIComponent(reservation.reservationId)}`}
              className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne inline-flex min-h-12 items-center justify-center gap-3 rounded-control px-5 font-bold transition-colors"
            >
              تفاصيل الحجز <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
            <Link
              to="/reservations"
              className="text-navy inline-flex min-h-12 items-center px-3 font-bold underline-offset-4 hover:underline"
            >
              عرض حجوزاتي
            </Link>
          </div>
        </div>
      </Card>
    </section>
  );
}

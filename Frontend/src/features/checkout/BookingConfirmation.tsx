import { ArrowLeft, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui';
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
        <header className="checkout-payment-banner bg-emerald-dark text-ivory px-card py-9 sm:py-12">
          <CircleCheck
            aria-hidden="true"
            className="text-gold-light mb-4 size-9"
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
              <dd className="text-emerald-dark font-bold">
                <bdi>{reservation.reference}</bdi>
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
          <Link
            to="/reservations"
            className="bg-gold-light text-emerald-dark hover:bg-ivory mt-5 inline-flex min-h-12 items-center justify-center gap-3 rounded-control px-5 font-bold transition-colors"
          >
            عرض حجوزاتي <ArrowLeft aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Card>
    </section>
  );
}

import { CalendarCheck, Coins, LockKeyhole, Wallet } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  ErrorState,
  Input,
  EmptyState,
} from '@/components/ui';
import { formatCheckoutDate } from '@/features/checkout/checkoutModel';
import {
  dateInLatakia,
  numbers,
  syp,
  type LoadState,
} from '@/features/halls/hallDetails';
import {
  availabilityLabels,
  type decodeBookings,
  type decodeHallReport,
  type decodeOwnerAvailability,
} from './ownerHallData';
import { BookingDistribution } from './BookingDistribution';
import {
  DashboardSkeleton,
  DashboardStats,
  DashboardTable,
} from './DashboardLayout';

export type HallMonth = {
  history: NonNullable<ReturnType<typeof decodeBookings>>;
  summary: NonNullable<ReturnType<typeof decodeHallReport>>;
  availability: NonNullable<ReturnType<typeof decodeOwnerAvailability>>;
};

export function OwnerHallSchedule({
  month,
  changeMonth,
  resource,
  busy,
  onSave,
}: {
  month: string;
  changeMonth: (value: string) => void;
  resource: LoadState<HallMonth>;
  busy: boolean;
  onSave: (date: string, available: boolean) => Promise<boolean>;
}) {
  const [date, setDate] = useState('');
  const [pending, setPending] = useState<{
    date: string;
    available: boolean;
  } | null>(null);
  const data = resource.status === 'ready' ? resource.data : undefined;
  const selected = data?.availability.find((day) => day.date === date);
  const today = dateInLatakia();
  const booked = selected?.status === 'BOOKED';
  const canEdit = !busy && selected !== undefined && date >= today && !booked;
  const lastDay = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0),
  ).getUTCDate();

  return (
    <Card variant="outlined" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-midnight text-3xl font-bold">
          التوافر والحجوزات والتقرير الشهري
        </h2>
        <Input
          type="month"
          label="الشهر"
          value={month}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (
              /^\d{4}-(0[1-9]|1[0-2])$/.test(next) &&
              !next.startsWith('0000')
            )
              changeMonth(next);
          }}
        />
      </div>
      {resource.status === 'loading' && (
        <DashboardSkeleton label="جارٍ تحميل بيانات الشهر" />
      )}
      {resource.status === 'error' && (
        <ErrorState
          title="تعذّر تحميل بيانات الشهر"
          action={
            <Button variant="outline" onClick={resource.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      )}
      {data && (
        <>
          <section
            aria-labelledby="owner-availability-title"
            className="space-y-4"
          >
            <h3
              id="owner-availability-title"
              className="text-midnight text-2xl font-bold"
            >
              توافر القاعة
            </h3>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
              {data.availability.map((day) => (
                <li key={day.date}>
                  <button
                    type="button"
                    aria-pressed={date === day.date}
                    onClick={() => setDate(day.date)}
                    className="border-control-border bg-white text-navy hover:bg-ivory aria-pressed:border-gold-dark aria-pressed:bg-gold-champagne/30 flex min-h-12 w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-control border px-2 py-1 text-sm"
                  >
                    <time dateTime={day.date} dir="ltr">
                      {day.date}
                    </time>
                    <Badge
                      variant={
                        day.status === 'AVAILABLE'
                          ? 'success'
                          : day.status === 'BOOKED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {day.status === 'BOOKED' && (
                        <LockKeyhole
                          aria-hidden="true"
                          className="me-1 size-3"
                        />
                      )}
                      {availabilityLabels[day.status]}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
            {!data.availability.length && (
              <p className="text-muted">لا توجد بيانات توافر لهذا الشهر.</p>
            )}
            <Input
              type="date"
              label="التاريخ"
              value={date}
              min={`${month}-01`}
              max={`${month}-${lastDay}`}
              onChange={(event) => setDate(event.currentTarget.value)}
            />
            {booked && (
              <p role="status" className="text-danger">
                هذا التاريخ محجوز ولا يمكن تعديل توافره.
              </p>
            )}
            {date && !booked && date < today && (
              <p className="text-muted">لا يمكن تعديل التواريخ الماضية.</p>
            )}
            {date && !selected && date >= today && (
              <p className="text-muted">اختر تاريخاً من الشهر المعروض.</p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={!canEdit || selected?.status === 'AVAILABLE'}
                onClick={() => setPending({ date, available: true })}
              >
                فتح التاريخ
              </Button>
              <Button
                variant="outline"
                disabled={!canEdit || selected?.status === 'BLOCKED'}
                onClick={() => setPending({ date, available: false })}
              >
                إغلاق التاريخ
              </Button>
            </div>
          </section>
          <section
            aria-labelledby="owner-report-title"
            className="border-border space-y-4 border-t pt-5"
          >
            <h3
              id="owner-report-title"
              className="text-midnight text-2xl font-bold"
            >
              التقرير المالي
            </h3>
            <DashboardStats
              label="ملخص التقرير المالي"
              items={[
                {
                  label: 'عدد الحجوزات',
                  value: numbers.format(data.summary.bookingCount),
                  icon: CalendarCheck,
                },
                {
                  label: 'العربون المحصّل خلال الشهر',
                  value: syp.format(data.summary.depositsCollected),
                  icon: Coins,
                },
                {
                  label: 'المتبقي لحجوزات الشهر',
                  value: syp.format(data.summary.outstandingBalance),
                  icon: Wallet,
                },
              ]}
            />
            <BookingDistribution
              dates={data.history.map((booking) => booking.eventDate)}
              month={month}
            />
            <h3 className="text-midnight text-2xl font-bold">حجوزات الشهر</h3>
            {data.history.length ? (
              <DashboardTable
                label="حجوزات الشهر"
                headings={['صاحب الحجز', 'موعد المناسبة', 'الإجمالي']}
              >
                {data.history.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <p className="text-midnight font-bold">
                        {booking.customerName}
                      </p>
                      <p className="text-muted text-xs">
                        <bdi>{booking.reference}</bdi>
                      </p>
                    </td>
                    <td className="whitespace-nowrap">
                      {formatCheckoutDate(booking.eventDate)} ·{' '}
                      <bdi>{booking.eventTime}</bdi>
                    </td>
                    <td className="whitespace-nowrap">
                      <bdi>{syp.format(booking.totalPrice)}</bdi>
                    </td>
                  </tr>
                ))}
              </DashboardTable>
            ) : (
              <EmptyState title="لا توجد حجوزات مؤكدة في هذا الشهر." />
            )}
          </section>
        </>
      )}
      {pending && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
          title={
            pending.available ? 'تأكيد فتح التاريخ' : 'تأكيد إغلاق التاريخ'
          }
          description={
            pending.available
              ? 'سيصبح التاريخ قابلاً للحجز عند نشر القاعة.'
              : 'لن يكون التاريخ متاحاً للحجوزات الجديدة.'
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setPending(null)}>
                إلغاء
              </Button>
              <Button
                variant="gold"
                disabled={!canEdit || selected?.date !== pending.date}
                onClick={() => {
                  void onSave(pending.date, pending.available);
                  setPending(null);
                }}
              >
                تأكيد التغيير
              </Button>
            </>
          }
        >
          <p className="font-bold">{formatCheckoutDate(pending.date)}</p>
        </Dialog>
      )}
    </Card>
  );
}

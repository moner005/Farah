import { useCallback, useState } from 'react';
import { CalendarCheck, Coins, Wallet } from 'lucide-react';
import type { Reservation } from '@/api/reservations';
import { Badge, Button, Card, Dialog, Input, Select } from '@/components/ui';
import { formatCheckoutDate } from '@/features/checkout/checkoutModel';
import { numbers, syp } from '@/features/halls/hallDetails';
import { useHallResource } from '@/features/halls/useHallResource';
import { decodeBookings } from './ownerHallData';
import { BookingDistribution } from './BookingDistribution';
import { DashboardStats, DashboardTable } from './DashboardLayout';
import { SiteResourceFeedback } from './SiteResourceFeedback';
import { useSiteCatalog, type SiteClient } from './siteResources';

const paidAtFormat = new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Damascus',
});

function ReservationDetails({ reservation }: { reservation: Reservation }) {
  return (
    <div className="space-y-4">
      <dl className="grid gap-3 sm:grid-cols-2">
        {[
          ['مرجع الحجز', reservation.reference],
          ['القاعة', reservation.hallName],
          ['صاحب الحجز', reservation.customerName],
          ['رقم التواصل', reservation.customerPhone],
          [
            'تاريخ المناسبة',
            formatCheckoutDate(reservation.eventDate) ?? reservation.eventDate,
          ],
          ['وقت البدء', reservation.eventTime],
          ['السعر الأساسي', syp.format(reservation.basePrice)],
          ['الإجمالي', syp.format(reservation.totalPrice)],
          ['العربون المدفوع', syp.format(reservation.depositAmount)],
          ['المبلغ المتبقي', syp.format(reservation.remainingBalance)],
          ['طريقة الدفع', 'شام كاش'],
          [
            'وقت الدفع بتوقيت اللاذقية',
            paidAtFormat.format(new Date(reservation.paidAt)),
          ],
        ].map(([label, value]) => (
          <div key={label} className="bg-ivory rounded-control p-3">
            <dt className="text-muted text-sm">{label}</dt>
            <dd className="mt-1 font-bold wrap-anywhere">
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <h3 className="text-midnight text-xl font-bold">الخدمات المختارة</h3>
      {reservation.services.length ? (
        <ul className="divide-border divide-y">
          {reservation.services.map((service) => (
            <li
              key={service.id}
              className="flex flex-wrap justify-between gap-2 py-2"
            >
              <span className="wrap-anywhere">{service.name}</span>
              <bdi>{syp.format(service.price)}</bdi>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">لا توجد خدمات إضافية في هذا الحجز.</p>
      )}
    </div>
  );
}

export function SiteReservations({ client }: { client: SiteClient }) {
  const { accountId, request, revision } = client;
  const [hallId, setHallId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [month, setMonth] = useState('');
  const [selected, setSelected] = useState<Reservation | null>(null);
  const catalog = useSiteCatalog(client);
  const accounts = catalog.status === 'ready' ? catalog.data.accounts : [];
  const halls = catalog.status === 'ready' ? catalog.data.halls : [];
  const ownerIds = new Set(halls.map((hall) => hall.ownerId));
  const owners = accounts.filter(
    (account) => account.role === 'HALL_OWNER' || ownerIds.has(account.id),
  );
  const visibleHalls = halls.filter(
    (hall) => !ownerId || hall.ownerId === ownerId,
  );
  const load = useCallback(
    (signal: AbortSignal) => {
      const searchParams = new URLSearchParams();
      if (hallId) searchParams.set('hallId', hallId);
      if (ownerId) searchParams.set('ownerId', ownerId);
      if (month) searchParams.set('month', month);
      return request('site/reservations', decodeBookings, {
        signal,
        searchParams,
      });
    },
    [request, hallId, ownerId, month],
  );
  const resource = useHallResource(
    accountId
      ? JSON.stringify([accountId, revision, hallId, ownerId, month])
      : null,
    load,
  );
  const reservations = resource.status === 'ready' ? resource.data : [];

  return (
    <section aria-labelledby="site-reservations-title" className="space-y-4">
      <h2
        id="site-reservations-title"
        className="text-midnight text-3xl font-bold"
      >
        إدارة الحجوزات المؤكدة
      </h2>
      <Card
        variant="outlined"
        className="dashboard-filters grid gap-4 sm:grid-cols-3"
      >
        <Select
          name="reservation-owner"
          label="صاحب القاعة"
          value={ownerId}
          disabled={catalog.status !== 'ready'}
          onChange={(event) => {
            const next = event.currentTarget.value;
            setOwnerId(next);
            if (
              next &&
              !halls.some((hall) => hall.id === hallId && hall.ownerId === next)
            )
              setHallId('');
          }}
        >
          <option value="">جميع أصحاب القاعات</option>
          {owners.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.name} · {owner.email}
            </option>
          ))}
        </Select>
        <Select
          name="reservation-hall"
          label="القاعة"
          value={hallId}
          disabled={catalog.status !== 'ready'}
          onChange={(event) => setHallId(event.currentTarget.value)}
        >
          <option value="">جميع القاعات</option>
          {visibleHalls.map((hall) => (
            <option key={hall.id} value={hall.id}>
              {hall.name}
            </option>
          ))}
        </Select>
        <Input
          type="month"
          name="reservation-month"
          label="شهر المناسبة"
          value={month}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (!value || /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(value))
              setMonth(value);
          }}
        />
      </Card>
      <SiteResourceFeedback state={catalog} label="خيارات القاعات والمالكين" />
      <SiteResourceFeedback
        state={resource}
        label="الحجوزات"
        empty={
          reservations.length
            ? undefined
            : 'لا توجد حجوزات مؤكدة ضمن هذه التصفية.'
        }
      />
      {reservations.length > 0 && (
        <>
          <DashboardStats
            label="ملخص الحجوزات المطابقة"
            items={[
              {
                label: 'الحجوزات المطابقة',
                value: numbers.format(reservations.length),
                icon: CalendarCheck,
              },
              {
                label: 'عربون الحجوزات المطابقة',
                value: syp.format(
                  reservations.reduce(
                    (sum, item) => sum + item.depositAmount,
                    0,
                  ),
                ),
                icon: Coins,
              },
              {
                label: 'المتبقي للحجوزات المطابقة',
                value: syp.format(
                  reservations.reduce(
                    (sum, item) => sum + item.remainingBalance,
                    0,
                  ),
                ),
                icon: Wallet,
              },
            ]}
          />
          <BookingDistribution
            dates={reservations.map((item) => item.eventDate)}
            month={month}
          />
          <DashboardTable
            label="الحجوزات المؤكدة"
            headings={[
              'القاعة والحجز',
              'موعد المناسبة',
              'العربون المدفوع',
              'المبلغ المتبقي',
              'الإجراء',
            ]}
          >
            {reservations.map((reservation) => (
              <tr key={reservation.id}>
                <td>
                  <div className="mb-1 flex items-center gap-2">
                    <p className="text-midnight min-w-0 font-bold wrap-anywhere">
                      {reservation.hallName}
                    </p>
                    <Badge
                      variant="success"
                      className="shrink-0 whitespace-nowrap"
                    >
                      مؤكد
                    </Badge>
                  </div>
                  <p className="text-muted text-xs">
                    <bdi>{reservation.reference}</bdi>
                  </p>
                </td>
                <td className="whitespace-nowrap">
                  {formatCheckoutDate(reservation.eventDate)} ·{' '}
                  <bdi>{reservation.eventTime}</bdi>
                </td>
                <td className="whitespace-nowrap">
                  <bdi>{syp.format(reservation.depositAmount)}</bdi>
                </td>
                <td className="whitespace-nowrap">
                  <bdi>{syp.format(reservation.remainingBalance)}</bdi>
                </td>
                <td>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelected(reservation)}
                  >
                    تفاصيل الحجز
                  </Button>
                </td>
              </tr>
            ))}
          </DashboardTable>
        </>
      )}
      {selected && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setSelected(null);
          }}
          title="تفاصيل الحجز"
        >
          <ReservationDetails reservation={selected} />
        </Dialog>
      )}
    </section>
  );
}

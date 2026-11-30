import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { requestJson } from '@/api/transport';
import { Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/features/auth/session';

type ManagedHall = {
  id: string;
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  contactPhone: string;
  status: string;
  eventTimes: { time: string; mealPeriod: string }[];
  services: {
    id: string;
    name: string;
    type: string;
    price: number;
    active: boolean;
  }[];
};
type Booking = {
  id: string;
  reference: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  totalPrice: number;
};
type Report = {
  bookingCount: number;
  depositsCollected: number;
  outstandingBalance: number;
};
const listHalls = (v: unknown): ManagedHall[] | undefined =>
  Array.isArray(v) &&
  v.every(
    (h) =>
      h &&
      typeof h.id === 'string' &&
      typeof h.name === 'string' &&
      Array.isArray(h.services) &&
      Array.isArray(h.eventTimes),
  )
    ? (v as ManagedHall[])
    : undefined;
const object = (v: unknown): object | undefined =>
  v && typeof v === 'object' ? v : undefined;
const bookings = (v: unknown): Booking[] | undefined =>
  Array.isArray(v) &&
  v.every(
    (b) =>
      b &&
      ['id', 'reference', 'customerName', 'eventDate', 'eventTime'].every(
        (k) => typeof b[k] === 'string',
      ) &&
      typeof b.totalPrice === 'number',
  )
    ? (v as Booking[])
    : undefined;
const report = (v: unknown): Report | undefined =>
  v &&
  typeof v === 'object' &&
  ['bookingCount', 'depositsCollected', 'outstandingBalance'].every(
    (k) => typeof (v as Record<string, unknown>)[k] === 'number',
  )
    ? (v as Report)
    : undefined;
const inputClass =
  'border-border bg-surface min-h-11 rounded-control border px-3';
export function OwnerDashboard() {
  const { session } = useAuth();
  const token = session.status === 'authenticated' ? session.accessToken : '';
  const [halls, setHalls] = useState<ManagedHall[]>([]);
  const [selected, setSelected] = useState('');
  const [month, setMonth] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Damascus' })
      .format()
      .slice(0, 7),
  );
  const [date, setDate] = useState('');
  const [history, setHistory] = useState<Booking[]>([]);
  const [availability, setAvailability] = useState<
    { date: string; status: string }[]
  >([]);
  const [summary, setSummary] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const hall = halls.find((h) => h.id === selected);
  const load = useCallback(async () => {
    try {
      const data = await requestJson('owner/halls', listHalls, {
        accessToken: token,
      });
      setHalls(data);
      setSelected((old) => old || data[0]?.id || '');
    } catch {
      setError('تعذّر تحميل القاعات.');
    }
  }, [token]);
  useEffect(() => {
    if (token) void Promise.resolve().then(load);
  }, [token, load]);
  const loadReport = useCallback(async () => {
    if (!selected) return;
    try {
      const query = new URLSearchParams({ month });
      const [a, b, calendar] = await Promise.all([
        requestJson(
          `owner/halls/${encodeURIComponent(selected)}/reservations`,
          bookings,
          { accessToken: token, searchParams: query },
        ),
        requestJson(
          `owner/halls/${encodeURIComponent(selected)}/reports`,
          report,
          { accessToken: token, searchParams: query },
        ),
        requestJson(
          `owner/halls/${encodeURIComponent(selected)}/availability`,
          (value) =>
            Array.isArray(value) &&
            value.every(
              (day) =>
                day &&
                typeof day.date === 'string' &&
                ['AVAILABLE', 'BLOCKED', 'BOOKED'].includes(day.status),
            )
              ? (value as { date: string; status: string }[])
              : undefined,
          { accessToken: token, searchParams: query },
        ),
      ]);
      setHistory(a);
      setSummary(b);
      setAvailability(calendar);
    } catch {
      setError('تعذّر تحميل الحجوزات والتقرير.');
    }
  }, [selected, month, token]);
  useEffect(() => {
    void Promise.resolve().then(loadReport);
  }, [loadReport]);
  async function change(
    path: string,
    method: 'POST' | 'PATCH' | 'PUT',
    body: object,
  ) {
    setBusy(true);
    setError('');
    try {
      await requestJson(path, object, { method, body, accessToken: token });
      await load();
      await loadReport();
      return true;
    } catch {
      setError('تعذّر حفظ التغييرات. تحقق من البيانات وحاول مرة أخرى.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void change('owner/halls', 'POST', {
      name: data.get('name'),
      description: data.get('description'),
      location: data.get('location'),
      capacity: Number(data.get('capacity')),
      basePrice: Number(data.get('basePrice')),
      contactPhone: data.get('contactPhone'),
    }).then((ok) => {
      if (ok) form.reset();
    });
  }
  function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hall) return;
    const data = new FormData(event.currentTarget);
    void change(`owner/halls/${encodeURIComponent(hall.id)}`, 'PATCH', {
      name: data.get('name'),
      description: data.get('description'),
      location: data.get('location'),
      capacity: Number(data.get('capacity')),
      basePrice: Number(data.get('basePrice')),
      contactPhone: data.get('contactPhone'),
      eventTimes: [
        { time: data.get('time'), mealPeriod: data.get('mealPeriod') },
        ...hall.eventTimes.slice(1),
      ],
      status: data.get('status'),
    });
  }
  function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hall) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    void change(`owner/halls/${encodeURIComponent(hall.id)}/services`, 'POST', {
      name: data.get('name'),
      type: data.get('type'),
      price: Number(data.get('price')),
      active: true,
    }).then((ok) => {
      if (ok) form.reset();
    });
  }
  return (
    <div className="space-y-6">
      <h1 className="text-emerald-dark text-4xl font-bold">لوحة صاحب القاعة</h1>
      {error && <p role="alert">{error}</p>}
      <Card>
        <h2 className="text-2xl font-bold">إضافة قاعة</h2>
        <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input required name="name" label="اسم القاعة" />
          <Input required name="location" label="الموقع" />
          <Input required name="description" label="الوصف" />
          <Input required name="contactPhone" label="هاتف التواصل" />
          <Input required type="number" min="1" name="capacity" label="السعة" />
          <Input
            required
            type="number"
            min="1"
            name="basePrice"
            label="السعر الأساسي بالليرة السورية"
          />
          <Button disabled={busy} type="submit">
            إضافة القاعة
          </Button>
        </form>
      </Card>
      <label className="block font-bold">
        اختر القاعة{' '}
        <select
          className={inputClass}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">اختر القاعة</option>
          {halls.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </label>
      {hall && (
        <>
          <Card>
            <h2 className="text-2xl font-bold">بيانات القاعة ونشرها</h2>
            <form
              key={hall.id}
              onSubmit={edit}
              className="mt-4 grid gap-3 sm:grid-cols-2"
            >
              <Input
                required
                name="name"
                label="اسم القاعة"
                defaultValue={hall.name}
              />
              <Input
                required
                name="location"
                label="الموقع"
                defaultValue={hall.location}
              />
              <Input
                required
                name="description"
                label="الوصف"
                defaultValue={hall.description}
              />
              <Input
                required
                name="contactPhone"
                label="هاتف التواصل"
                defaultValue={hall.contactPhone}
              />
              <Input
                required
                type="number"
                min="1"
                name="capacity"
                label="السعة"
                defaultValue={hall.capacity}
              />
              <Input
                required
                type="number"
                min="1"
                name="basePrice"
                label="السعر الأساسي"
                defaultValue={hall.basePrice}
              />
              <Input
                required
                type="time"
                name="time"
                label="وقت بدء المناسبة"
                defaultValue={hall.eventTimes[0]?.time}
              />
              <label>
                نوع الوجبة{' '}
                <select
                  className={inputClass}
                  name="mealPeriod"
                  defaultValue={hall.eventTimes[0]?.mealPeriod ?? 'NONE'}
                >
                  <option value="NONE">بلا وجبة</option>
                  <option value="LUNCH">غداء</option>
                  <option value="DINNER">عشاء</option>
                </select>
              </label>
              <label>
                حالة القاعة{' '}
                <select
                  className={inputClass}
                  name="status"
                  defaultValue={hall.status}
                >
                  <option value="DRAFT">مسودة</option>
                  <option value="PUBLISHED">منشورة</option>
                </select>
              </label>
              <Button disabled={busy} type="submit">
                حفظ بيانات القاعة
              </Button>
            </form>
          </Card>
          <Card>
            <h2 className="text-2xl font-bold">الخدمات الإضافية</h2>
            <ul>
              {hall.services.map((s) => (
                <li key={s.id} className="my-3">
                  {s.name} — {s.price} ل.س.{' '}
                  <Button
                    disabled={busy}
                    variant="outline"
                    onClick={() =>
                      void change(
                        `owner/halls/${encodeURIComponent(hall.id)}/services/${encodeURIComponent(s.id)}`,
                        'PATCH',
                        { active: !s.active },
                      )
                    }
                  >
                    {s.active ? 'إيقاف' : 'تفعيل'}
                  </Button>
                </li>
              ))}
            </ul>
            <form onSubmit={addService} className="grid gap-3 sm:grid-cols-2">
              <Input required name="name" label="اسم الخدمة" />
              <Input
                required
                type="number"
                min="0"
                name="price"
                label="السعر"
              />
              <label>
                نوع الخدمة{' '}
                <select className={inputClass} name="type">
                  <option value="OTHER">أخرى</option>
                  <option value="PHOTOGRAPHY">تصوير</option>
                  <option value="DECOR">زينة</option>
                  <option value="LUNCH">غداء</option>
                  <option value="DINNER">عشاء</option>
                </select>
              </label>
              <Button disabled={busy} type="submit">
                إضافة خدمة
              </Button>
            </form>
          </Card>
          <Card>
            <h2 className="text-2xl font-bold">التوافر</h2>
            <p>توافر شهر {month}:</p>
            <ul className="flex flex-wrap gap-2">
              {availability.map((day) => (
                <li
                  key={day.date}
                  className="border-border rounded-control border p-2"
                >
                  <bdi>{day.date}</bdi> —{' '}
                  {day.status === 'AVAILABLE'
                    ? 'متاح'
                    : day.status === 'BOOKED'
                      ? 'محجوز'
                      : 'مغلق'}
                </li>
              ))}
            </ul>
            <Input
              type="date"
              label="التاريخ"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <div className="mt-3 flex gap-3">
              <Button
                disabled={busy || !date}
                onClick={() =>
                  void change(
                    `owner/halls/${encodeURIComponent(hall.id)}/availability/${date}`,
                    'PUT',
                    { available: true },
                  )
                }
              >
                فتح التاريخ
              </Button>
              <Button
                variant="outline"
                disabled={busy || !date}
                onClick={() =>
                  void change(
                    `owner/halls/${encodeURIComponent(hall.id)}/availability/${date}`,
                    'PUT',
                    { available: false },
                  )
                }
              >
                إغلاق التاريخ
              </Button>
            </div>
          </Card>
          <Card>
            <h2 className="text-2xl font-bold">الحجوزات والتقرير الشهري</h2>
            <Input
              type="month"
              label="الشهر"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
            {summary && (
              <p>
                عدد الحجوزات: {summary.bookingCount} · العربون المحصّل:{' '}
                {summary.depositsCollected} ل.س. · المتبقي:{' '}
                {summary.outstandingBalance} ل.س.
              </p>
            )}
            <ul>
              {history.map((b) => (
                <li key={b.id}>
                  {b.reference} — {b.customerName} — {b.eventDate} —{' '}
                  {b.eventTime} — {b.totalPrice} ل.س.
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

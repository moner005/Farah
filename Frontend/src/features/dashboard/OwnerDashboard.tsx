import { useCallback, useState, type FormEvent } from 'react';
import { Building2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  Select,
} from '@/components/ui';
import { ApiError } from '@/api/transport';
import { dateInLatakia } from '@/features/halls/hallDetails';
import { useHallResource } from '@/features/halls/useHallResource';
import { ForbiddenPage } from '@/pages/RoutePages';
import {
  HallFieldsInputs,
  OwnerHallEditor,
  type HallDraft,
} from './OwnerHallEditor';
import { OwnerHallSchedule, type HallMonth } from './OwnerHallSchedule';
import { OwnerHallServices } from './OwnerHallServices';
import {
  decodeBookings,
  decodeHallReport,
  decodeManagedHalls,
  decodeOwnerAvailability,
  readHallFields,
  type HallServiceInput,
  type ManagedHall,
} from './ownerHallData';
import {
  isDashboardForbidden,
  useDashboardRequests,
} from './useDashboardRequests';

export function OwnerDashboard() {
  const { accountId, request, mutate, revision, busy, mutationError } =
    useDashboardRequests();
  const [selectedId, setSelectedId] = useState<string>();
  const [month, setMonth] = useState(() => dateInLatakia().slice(0, 7));
  const [calendarRevision, setCalendarRevision] = useState(0);
  const [saved, setSaved] = useState('');
  const [creationError, setCreationError] = useState('');
  const [lastList, setLastList] = useState<{
    accountId: string;
    halls: ManagedHall[];
  } | null>(null);
  const loadHalls = useCallback(
    (signal: AbortSignal) =>
      request('owner/halls', decodeManagedHalls, { signal }),
    [request],
  );
  const hallsResource = useHallResource(
    accountId ? JSON.stringify([accountId, revision]) : null,
    loadHalls,
  );
  if (
    accountId &&
    hallsResource.status === 'ready' &&
    (lastList?.accountId !== accountId || lastList.halls !== hallsResource.data)
  ) {
    setLastList({ accountId, halls: hallsResource.data });
  }
  const halls =
    hallsResource.status === 'ready'
      ? hallsResource.data
      : lastList?.accountId === accountId
        ? (lastList?.halls ?? [])
        : [];
  const hall = halls.find((item) => item.id === selectedId) ?? halls[0];
  const hallId = hall?.id;
  const loadReport = useCallback(
    async (signal: AbortSignal): Promise<HallMonth> => {
      if (!hallId) throw new ApiError('configuration');
      const path = `owner/halls/${encodeURIComponent(hallId)}`;
      const options = { signal, searchParams: new URLSearchParams({ month }) };
      const [history, summary, availability] = await Promise.all([
        request(
          `${path}/reservations`,
          (body) => {
            const reservations = decodeBookings(body);
            if (
              reservations?.every(
                (item) =>
                  item.hallId === hallId &&
                  item.eventDate.startsWith(month + '-'),
              )
            )
              return reservations;
          },
          options,
        ),
        request(
          `${path}/reports`,
          (body) => decodeHallReport(body, hallId, month),
          options,
        ),
        request(
          `${path}/availability`,
          (body) => decodeOwnerAvailability(body, month),
          options,
        ),
      ]);
      return { history, summary, availability };
    },
    [request, hallId, month],
  );
  const report = useHallResource(
    accountId && hallId
      ? JSON.stringify([accountId, hallId, month, revision, calendarRevision])
      : null,
    loadReport,
  );
  const working = busy || hallsResource.status === 'loading';

  if (
    isDashboardForbidden(mutationError) ||
    (hallsResource.status === 'error' &&
      isDashboardForbidden(hallsResource.error)) ||
    (report.status === 'error' && isDashboardForbidden(report.error))
  )
    return <ForbiddenPage />;

  async function save(
    path: string,
    method: 'POST' | 'PATCH' | 'PUT',
    body: object,
    message: string,
  ) {
    setSaved('');
    const ok = await mutate(path, method, body);
    if (ok) setSaved(message);
    return ok;
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working) return;
    const form = event.currentTarget;
    const body = readHallFields(new FormData(form));
    if (
      !body.name ||
      !body.description ||
      !body.location ||
      body.contactPhone.length < 5
    ) {
      setCreationError('أكمل بيانات القاعة ورقم التواصل.');
      return;
    }
    setCreationError('');
    void save('owner/halls', 'POST', body, 'تمت إضافة القاعة كمسودة.').then(
      (ok) => {
        if (ok) form.reset();
      },
    );
  }

  const selectedPath = hall ? `owner/halls/${encodeURIComponent(hall.id)}` : '';

  function saveHall(draft: HallDraft) {
    if (!hall) return;
    const { eventTimes, ...fields } = draft;
    const savedMeals = new Map(
      hall.eventTimes.map(({ time, mealPeriod }) => [time, mealPeriod]),
    );
    const timesChanged =
      eventTimes.length !== savedMeals.size ||
      eventTimes.some(
        ({ time, mealPeriod }) => savedMeals.get(time) !== mealPeriod,
      );
    const message =
      draft.status === hall.status
        ? 'تم حفظ بيانات القاعة.'
        : draft.status === 'PUBLISHED'
          ? 'تم نشر القاعة.'
          : 'تم إلغاء نشر القاعة.';
    void save(
      selectedPath,
      'PATCH',
      timesChanged ? { ...fields, eventTimes } : fields,
      message,
    );
  }

  function saveService(input: HallServiceInput, id?: string) {
    const path = `${selectedPath}/services`;
    return id
      ? save(
          `${path}/${encodeURIComponent(id)}`,
          'PATCH',
          input,
          'تم حفظ الخدمة.',
        )
      : save(path, 'POST', input, 'تمت إضافة الخدمة.');
  }

  async function saveAvailability(date: string, available: boolean) {
    const ok = await save(
      `${selectedPath}/availability/${date}`,
      'PUT',
      { available },
      available ? 'تم فتح التاريخ للحجز.' : 'تم إغلاق التاريخ.',
    );
    if (!ok) setCalendarRevision((value) => value + 1);
    return ok;
  }

  return (
    <div className="space-y-6">
      <header className="bg-midnight text-ivory rounded-card p-card">
        <span
          aria-hidden="true"
          className="bg-gold-champagne mb-4 block h-px w-12"
        />
        <h1 className="text-4xl font-bold">لوحة صاحب القاعة</h1>
      </header>
      {busy && <LoadingSpinner label="جارٍ حفظ التغييرات" />}
      {saved && (
        <p
          role="status"
          className="bg-success/10 text-success-strong rounded-control px-4 py-3 font-bold"
        >
          {saved}
        </p>
      )}
      {mutationError != null && (
        <ErrorState
          title="تعذّر حفظ التغييرات"
          description={
            mutationError instanceof ApiError && mutationError.status === 409
              ? 'تغيّرت حالة البيانات. راجع المعلومات المحدّثة قبل المحاولة مجدداً.'
              : 'تحقّق من البيانات وحاول مرة أخرى.'
          }
        />
      )}
      {hallsResource.status === 'error' && (
        <ErrorState
          title="تعذّر تحميل القاعات"
          action={
            <Button variant="outline" onClick={hallsResource.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      )}
      {hallsResource.status === 'loading' && (
        <LoadingSpinner label="جارٍ تحميل القاعات" />
      )}
      <Card variant="outlined">
        <h2 className="text-midnight text-2xl font-bold">إضافة قاعة</h2>
        <form onSubmit={create} className="mt-4">
          <fieldset
            disabled={working}
            className="grid min-w-0 gap-4 sm:grid-cols-2"
          >
            <HallFieldsInputs />
            {creationError && (
              <p role="alert" className="text-danger sm:col-span-2">
                {creationError}
              </p>
            )}
            <Button type="submit" className="w-fit">
              إضافة القاعة
            </Button>
          </fieldset>
        </form>
      </Card>
      {hallsResource.status === 'ready' && !halls.length && (
        <EmptyState
          title="لا توجد قاعات مسجلة بعد"
          icon={<Building2 aria-hidden="true" className="size-6" />}
        />
      )}
      {hall && (
        <>
          <Card
            variant="outlined"
            className="flex flex-wrap items-end justify-between gap-4"
          >
            <div className="w-full sm:max-w-sm">
              <Select
                label="اختر القاعة"
                value={hall.id}
                onChange={(event) => {
                  setSelectedId(event.currentTarget.value);
                  setSaved('');
                }}
              >
                {halls.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </div>
            <Badge
              variant={hall.status === 'PUBLISHED' ? 'success' : 'neutral'}
            >
              {hall.status === 'PUBLISHED' ? 'منشورة' : 'مسودة'}
            </Badge>
          </Card>
          <OwnerHallEditor
            key={hall.id}
            hall={hall}
            busy={working}
            onSave={saveHall}
          />
          <OwnerHallServices
            key={`services:${hall.id}`}
            services={hall.services}
            busy={working}
            save={saveService}
          />
          <OwnerHallSchedule
            key={`${hall.id}:${month}`}
            month={month}
            changeMonth={setMonth}
            resource={report}
            busy={working}
            onSave={saveAvailability}
          />
        </>
      )}
    </div>
  );
}

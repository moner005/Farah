import { useCallback, useState, type FormEvent } from 'react';
import {
  Building2,
  CalendarDays,
  ClipboardPenLine,
  ImagePlus,
  Sparkles,
  Store,
} from 'lucide-react';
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
import { dateInLatakia, numbers } from '@/features/halls/hallDetails';
import { useHallResource } from '@/features/halls/useHallResource';
import { ForbiddenPage } from '@/pages/RoutePages';
import {
  DashboardLayout,
  DashboardSkeleton,
  DashboardStats,
} from './DashboardLayout';
import { HallFieldsInputs, OwnerHallEditor } from './OwnerHallEditor';
import { OwnerHallSchedule, type HallMonth } from './OwnerHallSchedule';
import { OwnerHallServices } from './OwnerHallServices';
import {
  decodeBookings,
  decodeHallReport,
  decodeManagedHalls,
  decodeOwnerAvailability,
  hallPatch,
  readHallFields,
  type HallDraft,
  type HallServiceInput,
  type ManagedHall,
} from './ownerHallData';
import {
  isDashboardForbidden,
  useDashboardRequests,
} from './useDashboardRequests';

const sections = [
  { id: 'halls', label: 'قاعاتي', icon: Building2 },
  { id: 'details', label: 'بيانات القاعة', icon: ImagePlus },
  { id: 'services', label: 'الخدمات', icon: Sparkles },
  { id: 'schedule', label: 'التوافر والتقارير', icon: CalendarDays },
] as const;
type Section = (typeof sections)[number]['id'];

export function OwnerDashboard() {
  const { accountId, request, mutate, revision, busy, mutationError } =
    useDashboardRequests();
  const [selectedId, setSelectedId] = useState<string>();
  const [section, setSection] = useState<Section>('halls');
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
    const message =
      draft.status === hall.status
        ? 'تم حفظ بيانات القاعة.'
        : draft.status === 'PUBLISHED'
          ? 'تم نشر القاعة.'
          : 'تم إلغاء نشر القاعة.';
    void save(selectedPath, 'PATCH', hallPatch(hall, draft), message);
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

  const activeSection = hall ? section : 'halls';
  const published = halls.filter((item) => item.status === 'PUBLISHED').length;
  const hallContext = hall && (
    <Card
      variant="outlined"
      className="dashboard-filters flex flex-wrap items-end justify-between gap-3"
      padding="sm"
    >
      <div className="w-full min-w-0 sm:max-w-xs">
        <Select
          label="اختر القاعة"
          value={hall.id}
          disabled={busy}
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
      <Badge variant={hall.status === 'PUBLISHED' ? 'success' : 'neutral'}>
        {hall.status === 'PUBLISHED' ? 'منشورة' : 'مسودة'}
      </Badge>
    </Card>
  );

  return (
    <DashboardLayout
      title="لوحة صاحب القاعة"
      navigationLabel="أقسام إدارة القاعة"
      active={activeSection}
      items={sections.map((item) => ({
        ...item,
        disabled: busy || (!hall && item.id !== 'halls'),
      }))}
      onSelect={setSection}
      context={hallContext}
    >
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
        <DashboardSkeleton label="جارٍ تحميل القاعات" />
      )}
      <div
        hidden={activeSection !== 'halls'}
        className="dashboard-panel space-y-4"
      >
        {hallsResource.status === 'ready' && (
          <DashboardStats
            label="ملخص القاعات"
            items={[
              {
                label: 'إجمالي القاعات',
                value: numbers.format(halls.length),
                icon: Building2,
              },
              {
                label: 'القاعات المنشورة',
                value: numbers.format(published),
                icon: Store,
              },
              {
                label: 'القاعات المسودة',
                value: numbers.format(halls.length - published),
                icon: ClipboardPenLine,
              },
            ]}
          />
        )}
        {hallsResource.status === 'ready' && !halls.length && (
          <EmptyState
            title="لا توجد قاعات مسجلة بعد"
            description="أضف قاعتك الأولى لتتمكن من إعداد خدماتها ومواعيدها."
            icon={<Building2 aria-hidden="true" className="size-6" />}
          />
        )}
        <Card variant="outlined" className="dashboard-filters">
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
      </div>
      {hall && (
        <>
          <div
            hidden={activeSection !== 'details'}
            className="dashboard-panel min-w-0"
          >
            <OwnerHallEditor
              key={hall.id}
              hall={hall}
              busy={working}
              onSave={saveHall}
            />
          </div>
          <div
            hidden={activeSection !== 'services'}
            className="dashboard-panel min-w-0"
          >
            <OwnerHallServices
              key={`services:${hall.id}`}
              services={hall.services}
              busy={working}
              save={saveService}
            />
          </div>
          <div
            hidden={activeSection !== 'schedule'}
            className="dashboard-panel min-w-0"
          >
            <OwnerHallSchedule
              key={`${hall.id}:${month}`}
              month={month}
              changeMonth={setMonth}
              resource={report}
              busy={working}
              onSave={saveAvailability}
            />
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

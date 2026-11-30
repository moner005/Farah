import { useCallback, useState } from 'react';
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSpinner,
} from '@/components/ui';
import { useHallResource } from '@/features/halls/useHallResource';
import { ForbiddenPage } from '@/pages/RoutePages';
import {
  isDashboardForbidden,
  useDashboardRequests,
} from './useDashboardRequests';

type Application = {
  id: string;
  hallName: string;
  location: string;
  contactPhone: string;
  status: string;
  reason: string | null;
};
function decodeApplications(value: unknown): Application[] | undefined {
  if (
    !Array.isArray(value) ||
    !value.every(
      (v) =>
        v &&
        ['id', 'hallName', 'location', 'contactPhone', 'status'].every(
          (k) => typeof v[k] === 'string',
        ) &&
        (typeof v.reason === 'string' || v.reason === null),
    )
  )
    return;
  return value as Application[];
}
export function SiteDashboard() {
  const { accountId, request, mutate, revision, busy, mutationError } =
    useDashboardRequests();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [missingReason, setMissingReason] = useState<string | null>(null);
  const load = useCallback(
    (signal: AbortSignal) =>
      request('site/applications', decodeApplications, { signal }),
    [request],
  );
  const resource = useHallResource(
    accountId ? JSON.stringify([accountId, revision]) : null,
    load,
  );
  const applications = resource.status === 'ready' ? resource.data : [];
  if (
    isDashboardForbidden(mutationError) ||
    (resource.status === 'error' && isDashboardForbidden(resource.error))
  )
    return <ForbiddenPage />;

  function review(id: string, decision: 'APPROVED' | 'REJECTED') {
    const reason = reasons[id]?.trim();
    if (decision === 'REJECTED' && !reason) {
      setMissingReason(id);
      return;
    }
    setMissingReason(null);
    void mutate(
      `site/applications/${encodeURIComponent(id)}`,
      'PATCH',
      decision === 'REJECTED' ? { decision, reason } : { decision },
    );
  }
  return (
    <div className="space-y-6">
      <h1 className="text-midnight text-4xl font-bold">لوحة إدارة الموقع</h1>
      <h2 className="text-2xl font-bold">طلبات أصحاب القاعات</h2>
      {mutationError != null && <ErrorState title="تعذّر حفظ القرار" />}
      {resource.status === 'error' && (
        <ErrorState
          title="تعذّر تحميل الطلبات"
          action={
            <Button variant="outline" onClick={resource.retry}>
              إعادة المحاولة
            </Button>
          }
        />
      )}
      {resource.status === 'loading' && (
        <LoadingSpinner label="جارٍ تحميل الطلبات" />
      )}
      {resource.status === 'ready' && applications.length === 0 && (
        <p>لا توجد طلبات حالياً.</p>
      )}
      {applications.map((app) => (
        <Card key={app.id}>
          <h3 className="text-2xl font-bold">{app.hallName}</h3>
          <p>
            {app.location} · <bdi>{app.contactPhone}</bdi>
          </p>
          <p>
            الحالة:{' '}
            {app.status === 'PENDING'
              ? 'قيد المراجعة'
              : app.status === 'APPROVED'
                ? 'مقبول'
                : 'مرفوض'}
          </p>
          {app.reason && <p>سبب الرفض: {app.reason}</p>}
          {app.status === 'PENDING' && (
            <div className="mt-4 space-y-3">
              <Input
                label="سبب الرفض"
                value={reasons[app.id] ?? ''}
                error={missingReason === app.id ? 'أدخل سبب الرفض.' : undefined}
                onChange={(e) => {
                  setReasons((old) => ({ ...old, [app.id]: e.target.value }));
                  if (missingReason === app.id) setMissingReason(null);
                }}
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={busy}
                  onClick={() => review(app.id, 'APPROVED')}
                >
                  قبول
                </Button>
                <Button
                  disabled={busy}
                  variant="outline"
                  onClick={() => review(app.id, 'REJECTED')}
                >
                  رفض
                </Button>
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

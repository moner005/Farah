import { useCallback, useEffect, useState } from 'react';
import { requestJson } from '@/api/transport';
import { Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/features/auth/session';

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
  const { session } = useAuth();
  const token = session.status === 'authenticated' ? session.accessToken : '';
  const [applications, setApplications] = useState<Application[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      setApplications(
        await requestJson('site/applications', decodeApplications, {
          accessToken: token,
        }),
      );
      setError('');
    } catch {
      setError('تعذّر تحميل الطلبات.');
    }
  }, [token]);
  useEffect(() => {
    if (token) void Promise.resolve().then(load);
  }, [token, load]);
  async function review(id: string, decision: 'APPROVED' | 'REJECTED') {
    const reason = reasons[id]?.trim();
    if (decision === 'REJECTED' && !reason) {
      setError('أدخل سبب الرفض.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await requestJson(
        `site/applications/${encodeURIComponent(id)}`,
        (v) => (v && typeof v === 'object' ? v : undefined),
        {
          method: 'PATCH',
          accessToken: token,
          body: decision === 'REJECTED' ? { decision, reason } : { decision },
        },
      );
      await load();
    } catch {
      setError('تعذّر حفظ القرار.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-emerald-dark text-4xl font-bold">
        لوحة إدارة الموقع
      </h1>
      <h2 className="text-2xl font-bold">طلبات أصحاب القاعات</h2>
      {error && <p role="alert">{error}</p>}
      {applications.length === 0 && <p>لا توجد طلبات حالياً.</p>}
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
                onChange={(e) =>
                  setReasons((old) => ({ ...old, [app.id]: e.target.value }))
                }
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={busy}
                  onClick={() => void review(app.id, 'APPROVED')}
                >
                  قبول
                </Button>
                <Button
                  disabled={busy}
                  variant="outline"
                  onClick={() => void review(app.id, 'REJECTED')}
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

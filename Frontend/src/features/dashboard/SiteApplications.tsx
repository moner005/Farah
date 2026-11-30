import { useCallback, useState } from 'react';
import { CircleCheck, CircleX, Hourglass } from 'lucide-react';
import type { HallOwnerApplication } from '@/api/hallOwnerApplications';
import { Badge, Button, Card, Dialog, Select, Textarea } from '@/components/ui';
import { useHallResource } from '@/features/halls/useHallResource';
import { numbers } from '@/features/halls/hallDetails';
import { DashboardStats } from './DashboardLayout';
import { applicationStatuses, decodeApplications } from './siteData';
import { SiteResourceFeedback } from './SiteResourceFeedback';
import type { SiteClient, SiteSave } from './siteResources';

type Status = HallOwnerApplication['status'];
type Decision = Exclude<Status, 'PENDING'>;

export function SiteApplications({
  client,
  save,
}: {
  client: SiteClient;
  save: SiteSave;
}) {
  const { accountId, request, revision, busy } = client;
  const [status, setStatus] = useState<Status | ''>('');
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [missingReason, setMissingReason] = useState<string | null>(null);
  const [pending, setPending] = useState<{
    application: HallOwnerApplication;
    decision: Decision;
    reason?: string;
  } | null>(null);
  const load = useCallback(
    (signal: AbortSignal) =>
      request('site/applications', decodeApplications, {
        signal,
        searchParams: status ? new URLSearchParams({ status }) : undefined,
      }),
    [request, status],
  );
  const resource = useHallResource(
    accountId ? JSON.stringify([accountId, revision, status]) : null,
    load,
  );
  const applications = resource.status === 'ready' ? resource.data : [];

  function review(application: HallOwnerApplication, decision: Decision) {
    const reason = reasons[application.id]?.trim();
    if (decision === 'REJECTED' && !reason) {
      setMissingReason(application.id);
      return;
    }
    setMissingReason(null);
    setPending({ application, decision, reason });
  }

  function confirm() {
    if (!pending || busy) return;
    const { application, reason, decision } = pending;
    const approved = decision === 'APPROVED';
    void save(
      `site/applications/${encodeURIComponent(application.id)}`,
      'PATCH',
      approved ? { decision } : { decision, reason },
      approved ? 'تم قبول الطلب.' : 'تم رفض الطلب.',
    );
    setPending(null);
  }

  return (
    <section aria-labelledby="site-applications-title" className="space-y-4">
      <h2
        id="site-applications-title"
        className="text-midnight text-3xl font-bold"
      >
        طلبات أصحاب القاعات
      </h2>
      {resource.status === 'ready' && !status && (
        <DashboardStats
          label="ملخص طلبات الانضمام"
          items={[
            {
              label: 'قيد المراجعة',
              value: numbers.format(
                applications.filter((item) => item.status === 'PENDING').length,
              ),
              icon: Hourglass,
            },
            {
              label: 'الطلبات المقبولة',
              value: numbers.format(
                applications.filter((item) => item.status === 'APPROVED')
                  .length,
              ),
              icon: CircleCheck,
            },
            {
              label: 'الطلبات المرفوضة',
              value: numbers.format(
                applications.filter((item) => item.status === 'REJECTED')
                  .length,
              ),
              icon: CircleX,
            },
          ]}
        />
      )}
      <Card variant="outlined" className="dashboard-filters">
        <div className="max-w-sm">
          <Select
            label="حالة الطلب"
            name="application-status"
            value={status}
            onChange={(event) =>
              setStatus(event.currentTarget.value as typeof status)
            }
          >
            <option value="">جميع الطلبات</option>
            {Object.entries(applicationStatuses).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </Card>
      <SiteResourceFeedback
        state={resource}
        label="الطلبات"
        empty={
          applications.length ? undefined : 'لا توجد طلبات ضمن هذه الحالة.'
        }
      />
      <ul className="grid gap-3 lg:grid-cols-2">
        {applications.map((application) => {
          const badge = applicationStatuses[application.status];
          return (
            <li key={application.id} className="min-w-0">
              <Card variant="outlined" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-midnight text-2xl font-bold wrap-anywhere">
                    {application.hallName}
                  </h3>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                <p className="text-muted wrap-anywhere">
                  {application.location} · <bdi>{application.contactPhone}</bdi>
                </p>
                {application.status === 'REJECTED' && application.reason && (
                  <dl className="bg-danger-soft rounded-control p-3">
                    <dt className="text-danger font-bold">سبب الرفض</dt>
                    <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">
                      {application.reason}
                    </dd>
                  </dl>
                )}
                {application.status === 'PENDING' && (
                  <div className="space-y-3">
                    <Textarea
                      label="سبب الرفض"
                      value={reasons[application.id] ?? ''}
                      disabled={busy}
                      error={
                        missingReason === application.id
                          ? 'أدخل سبب الرفض.'
                          : undefined
                      }
                      onChange={(event) => {
                        const reason = event.currentTarget.value;
                        setReasons((values) => ({
                          ...values,
                          [application.id]: reason,
                        }));
                        if (missingReason === application.id)
                          setMissingReason(null);
                      }}
                    />
                    <div className="flex flex-wrap gap-3">
                      <Button
                        disabled={busy}
                        onClick={() => review(application, 'APPROVED')}
                      >
                        قبول
                      </Button>
                      <Button
                        disabled={busy}
                        variant="outline"
                        onClick={() => review(application, 'REJECTED')}
                      >
                        رفض
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      {pending && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setPending(null);
          }}
          title={
            pending.decision === 'APPROVED'
              ? 'تأكيد قبول الطلب'
              : 'تأكيد رفض الطلب'
          }
          description={
            pending.decision === 'APPROVED'
              ? 'سيُمنح مقدم الطلب صلاحية صاحب قاعة.'
              : 'سيظهر السبب لمقدم الطلب في ملفه الشخصي.'
          }
          footer={
            <>
              <Button variant="outline" onClick={() => setPending(null)}>
                إلغاء
              </Button>
              <Button variant="gold" disabled={busy} onClick={confirm}>
                تأكيد القرار
              </Button>
            </>
          }
        >
          <p className="font-bold wrap-anywhere">
            {pending.application.hallName}
          </p>
          {pending.decision === 'REJECTED' && (
            <p className="text-muted mt-3 whitespace-pre-wrap wrap-anywhere">
              {pending.reason}
            </p>
          )}
        </Dialog>
      )}
    </section>
  );
}

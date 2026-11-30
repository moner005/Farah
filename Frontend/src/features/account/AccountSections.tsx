import { ClipboardList } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { dashboardRoutes } from '@/app/dashboardRoutes';
import { Badge, Button, Card, LoadingSpinner } from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import type { OwnerApplicationState } from './useOwnerApplication';

export function AccountBanner({
  title,
  titleClassName,
  children,
}: {
  title: ReactNode;
  titleClassName?: string;
  children: ReactNode;
}) {
  return (
    <header className="account-banner bg-midnight text-ivory relative isolate overflow-clip rounded-dialog px-card py-9 sm:px-10 sm:py-14">
      <span
        aria-hidden="true"
        className="bg-gold-champagne mb-5 block h-px w-14"
      />
      <h1
        className={
          titleClassName ??
          'text-4xl leading-tight font-bold text-balance sm:text-6xl'
        }
      >
        {title}
      </h1>
      <p className="text-ivory/90 mt-4 max-w-xl leading-7">{children}</p>
    </header>
  );
}

const applicationStatuses = {
  PENDING: { label: 'قيد المراجعة', variant: 'warning' },
  APPROVED: { label: 'مقبول', variant: 'success' },
  REJECTED: { label: 'مرفوض', variant: 'danger' },
} as const;

export function ApplicationStatus({
  state,
  refresh,
  showApplyLink = false,
}: {
  state: OwnerApplicationState;
  refresh: () => void;
  showApplyLink?: boolean;
}) {
  const { session } = useAuth();
  const role =
    session.status === 'authenticated' ? session.user.role : undefined;
  const application = state.status === 'ready' ? state.data : null;
  const decision = application ? applicationStatuses[application.status] : null;
  const verifyingRole =
    application?.status === 'APPROVED' && role === 'CUSTOMER';

  return (
    <Card variant="outlined" className="scroll-reveal border-gold/35">
      <section aria-label="حالة طلب الانضمام">
        <div className="flex items-center gap-3">
          <ClipboardList
            aria-hidden="true"
            className="text-gold-dark size-6 shrink-0"
          />
          <h2 className="text-midnight text-3xl font-bold">
            حالة طلب الانضمام
          </h2>
        </div>
        {state.status === 'loading' && (
          <LoadingSpinner
            label="جارٍ تحميل حالة الطلب"
            className="text-navy mt-4"
          />
        )}
        {state.status === 'guest' && (
          <p className="text-muted mt-3">سجّل الدخول لمتابعة حالة طلبك.</p>
        )}
        {state.status === 'forbidden' && (
          <p role="status" className="text-muted mt-3">
            متابعة طلبات الانضمام غير متاحة لهذا الحساب.
          </p>
        )}
        {state.status === 'error' && (
          <div className="mt-4 space-y-3">
            <p role="alert" className="text-danger">
              تعذّر تحميل حالة الطلب.
            </p>
            <Button variant="outline" size="sm" onClick={state.retry}>
              إعادة المحاولة
            </Button>
          </div>
        )}
        {application && decision && (
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-muted text-sm">حالة الطلب</dt>
              <dd className="mt-1">
                <Badge variant={decision.variant}>{decision.label}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted text-sm">اسم القاعة</dt>
              <dd className="font-bold wrap-anywhere">
                {application.hallName}
              </dd>
            </div>
            {application.status === 'REJECTED' && application.reason && (
              <div>
                <dt className="text-danger font-bold">سبب الرفض</dt>
                <dd className="text-muted mt-1 leading-7 whitespace-pre-wrap wrap-anywhere">
                  {application.reason}
                </dd>
              </div>
            )}
          </dl>
        )}
        {state.status === 'ready' && !application && (
          <div className="mt-3">
            <p className="text-muted">لا يوجد طلب انضمام لهذا الحساب.</p>
            {showApplyLink && role === 'CUSTOMER' && (
              <Link
                to="/apply"
                className="text-navy inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline"
              >
                قدّم طلب انضمام
              </Link>
            )}
          </div>
        )}
        {verifyingRole && (
          <p role="status" className="text-muted mt-3">
            تم قبول طلبك. حدّث الحالة للتحقق من صلاحية لوحة القاعة.
          </p>
        )}
        {(application?.status === 'PENDING' || verifyingRole) && (
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            className="mt-4"
          >
            تحديث حالة الطلب
          </Button>
        )}
        {role === 'HALL_OWNER' && (
          <Link
            to={dashboardRoutes.HALL_OWNER.path}
            className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne mt-4 inline-flex min-h-11 items-center rounded-control px-4 font-bold transition-colors"
          >
            {dashboardRoutes.HALL_OWNER.label}
          </Link>
        )}
      </section>
    </Card>
  );
}

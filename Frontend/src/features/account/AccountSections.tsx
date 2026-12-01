import { ClipboardList } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { dashboardRoutes } from '@/app/dashboardRoutes';
import { Badge, Button, Card, LoadingSpinner } from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import type { Locale } from '@/i18n/messages';
import { getMessages } from '@/i18n/messages';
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
  PENDING: { label: 'pending', variant: 'warning' },
  APPROVED: { label: 'approved', variant: 'success' },
  REJECTED: { label: 'rejected', variant: 'danger' },
} as const;

export function ApplicationStatus({
  state,
  refresh,
  showApplyLink = false,
  locale = 'ar',
}: {
  state: OwnerApplicationState;
  refresh: () => void;
  showApplyLink?: boolean;
  locale?: Locale;
}) {
  const { session } = useAuth();
  const role =
    session.status === 'authenticated' ? session.user.role : undefined;
  const application = state.status === 'ready' ? state.data : null;
  const decision = application ? applicationStatuses[application.status] : null;
  const verifyingRole =
    application?.status === 'APPROVED' && role === 'CUSTOMER';
  const text = getMessages(locale).application;

  return (
    <Card variant="outlined" className="scroll-reveal border-gold/35">
      <section aria-label={text.statusTitle}>
        <div className="flex items-center gap-3">
          <ClipboardList
            aria-hidden="true"
            className="text-gold-dark size-6 shrink-0"
          />
          <h2 className="text-heading text-3xl font-bold">
            {text.statusTitle}
          </h2>
        </div>
        {state.status === 'loading' && (
          <LoadingSpinner label={text.loading} className="text-action mt-4" />
        )}
        {state.status === 'guest' && (
          <p className="text-muted mt-3">{text.guest}</p>
        )}
        {state.status === 'forbidden' && (
          <p role="status" className="text-muted mt-3">
            {text.forbidden}
          </p>
        )}
        {state.status === 'error' && (
          <div className="mt-4 space-y-3">
            <p role="alert" className="text-danger">
              {text.error}
            </p>
            <Button variant="outline" size="sm" onClick={state.retry}>
              {text.retry}
            </Button>
          </div>
        )}
        {application && decision && (
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-muted text-sm">{text.status}</dt>
              <dd className="mt-1">
                <Badge variant={decision.variant}>{text[decision.label]}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted text-sm">{text.hallName}</dt>
              <dd className="font-bold wrap-anywhere">
                <bdi>{application.hallName}</bdi>
              </dd>
            </div>
            {application.status === 'REJECTED' && application.reason && (
              <div>
                <dt className="text-danger font-bold">
                  {text.rejectionReason}
                </dt>
                <dd className="text-muted mt-1 leading-7 whitespace-pre-wrap wrap-anywhere">
                  <bdi>{application.reason}</bdi>
                </dd>
              </div>
            )}
          </dl>
        )}
        {state.status === 'ready' && !application && (
          <div className="mt-3">
            <p className="text-muted">{text.noApplication}</p>
            {showApplyLink && role === 'CUSTOMER' && (
              <Link
                to="/apply"
                className="text-action inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline"
              >
                {text.apply}
              </Link>
            )}
          </div>
        )}
        {verifyingRole && (
          <p role="status" className="text-muted mt-3">
            {text.verifyApproval}
          </p>
        )}
        {(application?.status === 'PENDING' || verifyingRole) && (
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            className="mt-4"
          >
            {text.refresh}
          </Button>
        )}
        {role === 'HALL_OWNER' && (
          <Link
            to={dashboardRoutes.HALL_OWNER.path}
            className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne mt-4 inline-flex min-h-11 items-center rounded-control px-4 font-bold transition-colors"
          >
            {locale === 'ar'
              ? dashboardRoutes.HALL_OWNER.label
              : 'Hall owner dashboard'}
          </Link>
        )}
      </section>
    </Card>
  );
}

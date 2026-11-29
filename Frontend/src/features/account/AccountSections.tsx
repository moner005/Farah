import { ClipboardList } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui';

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
    <header className="account-banner bg-emerald-dark text-ivory relative isolate overflow-clip rounded-dialog px-card py-9 sm:px-10 sm:py-14">
      <span aria-hidden="true" className="bg-gold-light mb-5 block h-px w-14" />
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

export type OwnerApplicationStatus = {
  label: string;
  rejectionReason?: string;
};

export function ApplicationStatus({
  application,
}: {
  application?: OwnerApplicationStatus;
}) {
  return (
    <Card variant="outlined" className="account-reveal border-gold/35">
      <section aria-label="حالة طلب الانضمام">
        <div className="flex items-center gap-3">
          <ClipboardList
            aria-hidden="true"
            className="text-gold-dark size-6 shrink-0"
          />
          <h2 className="text-emerald-dark text-3xl font-bold">
            حالة طلب الانضمام
          </h2>
        </div>
        {application ? (
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-muted text-sm">حالة الطلب</dt>
              <dd className="font-bold">{application.label}</dd>
            </div>
            {application.rejectionReason && (
              <div>
                <dt className="text-danger font-bold">سبب الرفض</dt>
                <dd className="text-muted mt-1 leading-7 whitespace-pre-wrap wrap-anywhere">
                  {application.rejectionReason}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="text-muted mt-3 leading-7">
            متابعة حالة الطلب غير متاحة حالياً.
          </p>
        )}
      </section>
    </Card>
  );
}

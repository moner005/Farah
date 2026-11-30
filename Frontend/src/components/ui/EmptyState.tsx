import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
};

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'border-border bg-surface rounded-card border px-6 py-12 text-center sm:py-16',
        className,
      )}
    >
      <div className="bg-ivory text-emerald mx-auto mb-5 flex size-14 items-center justify-center rounded-full">
        {icon ?? <Inbox aria-hidden="true" className="size-6" />}
      </div>
      <h3 className="text-emerald-dark text-2xl font-bold">{title}</h3>
      {description && (
        <p className="text-muted mx-auto mt-3 max-w-md leading-7">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

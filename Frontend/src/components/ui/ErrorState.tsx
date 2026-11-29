import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type ErrorStateProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function ErrorState({
  title = 'حدث خطأ',
  description,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'border-danger/25 bg-surface rounded-card border px-4 py-7 text-center sm:px-6 sm:py-10',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="bg-danger-soft text-danger mx-auto mb-4 grid size-12 place-items-center rounded-full"
      >
        <CircleAlert className="size-6" />
      </span>
      <h3 className="text-ink text-xl font-bold">{title}</h3>
      {description && (
        <p className="text-muted mx-auto mt-2 max-w-md leading-7">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

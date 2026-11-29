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
        'border-danger/20 bg-danger-soft rounded-card border px-6 py-8 text-center sm:py-10',
        className,
      )}
    >
      <CircleAlert
        aria-hidden="true"
        className="text-danger mx-auto mb-4 size-8"
      />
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

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type LoadingSpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  decorative?: boolean;
};

const sizes = {
  sm: 'size-4 border-2',
  md: 'size-5 border-2',
  lg: 'size-8 border-[3px]',
};

export function LoadingSpinner({
  size = 'md',
  label = 'جارٍ التحميل',
  className,
  decorative = false,
  ...props
}: LoadingSpinnerProps) {
  return (
    <span
      role={decorative ? undefined : 'status'}
      aria-hidden={decorative || undefined}
      className={cn(
        'inline-flex items-center gap-2.5 text-sm font-medium',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'shrink-0 rounded-full border-current border-t-transparent motion-safe:animate-spin-soft',
          sizes[size],
        )}
      />
      {!decorative && <span>{label}</span>}
    </span>
  );
}

import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type LoadingSpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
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
  ...props
}: LoadingSpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={cn('inline-flex items-center', className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'animate-spin-soft rounded-full border-current border-t-transparent',
          sizes[size],
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

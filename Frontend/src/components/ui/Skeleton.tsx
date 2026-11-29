import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'bg-emerald/10 motion-safe:animate-pulse rounded-control',
        className,
      )}
      {...props}
    />
  );
}

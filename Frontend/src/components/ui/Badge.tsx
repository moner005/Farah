import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: 'success' | 'gold' | 'warning' | 'neutral' | 'danger';
};

const variants = {
  success: 'bg-success/10 text-success-strong ring-success/15',
  gold: 'bg-gold-champagne/35 text-gold-dark ring-gold-dark/20',
  warning: 'bg-warning-tint/35 text-warning-text ring-warning/20',
  neutral: 'bg-canvas text-ink ring-border',
  danger: 'bg-danger-soft text-danger ring-danger/15',
};

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex min-h-7 items-center rounded-full px-3 py-0.5 text-xs font-bold leading-5 ring-1 ring-inset sm:text-sm',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

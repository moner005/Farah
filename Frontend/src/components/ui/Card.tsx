import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: 'default' | 'outlined' | 'elevated';
  padding?: 'none' | 'sm' | 'md';
};

const variants = {
  default: 'border-border/80 bg-surface shadow-card',
  outlined: 'border-border bg-surface',
  elevated: 'border-gold-champagne/50 bg-surface shadow-lift',
};

const paddings = { none: '', sm: 'p-4 sm:p-5', md: 'p-card' };

export function Card({
  variant = 'default',
  padding = 'md',
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border',
        variants[variant],
        paddings[padding],
        className,
      )}
      {...props}
    />
  );
}

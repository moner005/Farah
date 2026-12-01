import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { LoadingSpinner } from './LoadingSpinner';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'gold' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
  children: ReactNode;
};

const variants = {
  primary: 'bg-navy text-white enabled:hover:bg-navy-hover shadow-card',
  gold: 'border border-gold/60 bg-gold-royal text-midnight enabled:hover:bg-gold-champagne shadow-card',
  outline: 'border border-action text-action enabled:hover:bg-action/5',
  ghost: 'text-action enabled:hover:bg-action/8',
};

const sizes = {
  sm: 'min-h-9 px-3.5 text-sm',
  md: 'min-h-11 px-5 text-base',
  lg: 'min-h-12 px-6 text-base sm:min-h-13 sm:text-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-control text-center font-bold transition-[background-color,border-color,box-shadow,translate] duration-(--motion-base) ease-luxury motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-y-0 focus-visible:outline-offset-2 disabled:opacity-55',
        variants[variant],
        (variant === 'primary' || variant === 'gold') && 'gold-shimmer',
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" decorative />}
      {children}
    </button>
  );
}

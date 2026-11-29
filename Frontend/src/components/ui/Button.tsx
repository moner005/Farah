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
  primary: 'bg-emerald text-white enabled:hover:bg-emerald-dark shadow-card',
  gold: 'border border-gold/60 bg-gold-light text-emerald-dark enabled:hover:bg-gold-light/80 shadow-card',
  outline: 'border border-emerald text-emerald enabled:hover:bg-emerald/5',
  ghost: 'text-emerald enabled:hover:bg-emerald/8',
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

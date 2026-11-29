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
  primary: 'bg-emerald text-white hover:bg-emerald-dark shadow-card',
  gold: 'bg-gold-dark text-white hover:bg-gold-hover shadow-card',
  outline: 'border border-emerald text-emerald hover:bg-emerald/5',
  ghost: 'text-emerald hover:bg-emerald/8',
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
        'inline-flex items-center justify-center gap-2 rounded-control font-bold transition-[background-color,box-shadow,transform] duration-[var(--motion-base)] ease-luxury hover:-translate-y-0.5 focus-visible:outline-offset-2 disabled:translate-y-0 disabled:opacity-55',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" />}
      {children}
    </button>
  );
}

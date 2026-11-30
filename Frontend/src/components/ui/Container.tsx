import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  size?: 'narrow' | 'default' | 'wide';
};

const sizes = { narrow: 'max-w-3xl', default: 'max-w-6xl', wide: 'max-w-7xl' };

export function Container({
  size = 'default',
  className,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn('px-page mx-auto w-full', sizes[size], className)}
      {...props}
    />
  );
}

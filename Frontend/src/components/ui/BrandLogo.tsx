import { cn } from '@/utils/cn';

type Props = {
  placement: 'navbar' | 'footer' | 'auth';
  decorative?: boolean;
  className?: string;
};

const sizes = {
  navbar: 'h-12 sm:h-[3.75rem]',
  footer: 'h-18 sm:h-21',
  auth: 'h-18 sm:h-24',
};

export function BrandLogo({ placement, decorative = false, className }: Props) {
  return (
    <img
      src="/images/logo.png"
      width={402}
      height={342}
      alt={decorative ? '' : 'فرح'}
      decoding="async"
      className={cn(
        'block w-auto max-w-full object-contain',
        sizes[placement],
        className,
      )}
    />
  );
}

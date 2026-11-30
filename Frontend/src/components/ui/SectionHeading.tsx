import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type SectionHeadingProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function SectionHeading({
  title,
  eyebrow,
  description,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-gold-dark mb-2 text-sm font-bold tracking-wide">
            {eyebrow}
          </p>
        )}
        <h2 className="text-emerald-dark text-3xl leading-snug font-bold sm:text-4xl">
          {title}
        </h2>
        {description && (
          <p className="text-muted mt-3 leading-8">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

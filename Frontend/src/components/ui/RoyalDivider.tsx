import { useEffect, useRef } from 'react';
import { cn } from '@/utils/cn';
import './royalDivider.css';

export function RoyalDivider({
  className,
  onDark = false,
}: {
  className?: string;
  onDark?: boolean;
}) {
  const divider = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ornament = divider.current;
    if (!ornament || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        ornament.dataset.drawn = '';
        observer.disconnect();
      },
      { threshold: 0.65 },
    );
    observer.observe(ornament);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={divider}
      aria-hidden="true"
      className={cn(
        'royal-divider',
        onDark && 'royal-divider-light',
        className,
      )}
    >
      <span className="royal-divider-diamond" />
    </div>
  );
}

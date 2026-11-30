import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, Skeleton } from '@/components/ui';
import './dashboard.css';

type NavigationItem<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
};

export function DashboardLayout<T extends string>({
  title,
  navigationLabel,
  items,
  active,
  onSelect,
  context,
  children,
}: {
  title: string;
  navigationLabel: string;
  items: readonly NavigationItem<T>[];
  active: T;
  onSelect: (item: T) => void;
  context?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="dashboard-shell grid gap-5 font-sans lg:grid-cols-[minmax(11.5rem,0.28fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <aside className="dashboard-sidebar rounded-card p-3 lg:sticky lg:top-24 lg:p-4">
        <nav
          aria-label={navigationLabel}
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1 lg:gap-2"
        >
          {items.map(({ id, label, icon: Icon, disabled }) => (
            <button
              key={id}
              type="button"
              aria-pressed={active === id}
              disabled={disabled}
              className="dashboard-nav-item flex min-h-11 min-w-0 items-center gap-2 rounded-control px-3 py-2 text-start text-sm leading-5 font-bold md:text-base"
              onClick={() => onSelect(id)}
            >
              <Icon aria-hidden="true" className="size-[1.1rem] shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 space-y-5">
        <header className="dashboard-header relative isolate overflow-hidden rounded-card px-card py-7 sm:py-9">
          <span className="dashboard-ornament mb-4" aria-hidden="true" />
          <h1 className="text-3xl leading-snug font-bold sm:text-5xl">
            {title}
          </h1>
        </header>
        {context}
        <div className="min-w-0 space-y-5">{children}</div>
      </div>
    </div>
  );
}

export function DashboardStats({
  items,
  label,
}: {
  items: readonly { label: string; value: string; icon: LucideIcon }[];
  label: string;
}) {
  return (
    <dl aria-label={label} className="grid gap-3 sm:grid-cols-3">
      {items.map(({ label: name, value, icon: Icon }) => (
        <div key={name} className="dashboard-stat min-w-0 rounded-control p-4">
          <Icon className="text-gold-dark mb-2 size-5" aria-hidden="true" />
          <dt className="text-muted text-sm leading-5">{name}</dt>
          <dd className="text-midnight mt-1 text-xl font-bold wrap-anywhere">
            <bdi>{value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="grid gap-3 sm:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <Card key={index} variant="outlined" className="space-y-3">
            <Skeleton className="size-6" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DashboardTable({
  label,
  headings,
  children,
}: {
  label: string;
  headings: readonly string[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="dashboard-table overflow-x-auto rounded-control"
    >
      <table className="w-full min-w-[32rem] text-start text-sm">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            {headings.map((heading) => (
              <th key={heading} scope="col">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

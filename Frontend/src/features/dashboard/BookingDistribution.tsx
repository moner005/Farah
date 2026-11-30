import { Card } from '@/components/ui';
import { numbers } from '@/features/halls/hallDetails';

const monthName = new Intl.DateTimeFormat('ar-SY', {
  year: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

export function BookingDistribution({
  dates,
  month,
}: {
  dates: readonly string[];
  month?: string;
}) {
  if (!dates.length) return null;
  const counts = new Map<string, number>();
  for (const date of dates) {
    const day = Number(date.slice(8, 10));
    const key = month
      ? String(1 + 7 * Math.floor((day - 1) / 7)).padStart(2, '0')
      : date.slice(0, 7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const max = Math.max(...counts.values());
  const monthEnd = month
    ? new Date(
        Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0),
      ).getUTCDate()
    : 0;
  return (
    <Card variant="outlined" padding="sm">
      <figure className="space-y-3">
        <figcaption className="text-midnight font-bold">
          {month
            ? 'توزيع الحجوزات حسب أسبوع المناسبة'
            : 'توزيع الحجوزات حسب شهر المناسبة'}
        </figcaption>
        <ul className="space-y-2">
          {[...counts]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([period, count]) => {
              const day = Number(period);
              const label = month
                ? `من ${numbers.format(day)} إلى ${numbers.format(Math.min(day + 6, monthEnd))}`
                : monthName.format(new Date(`${period}-01T00:00:00Z`));
              return (
                <li
                  key={period}
                  className="grid grid-cols-[minmax(5rem,auto)_minmax(1rem,1fr)_auto] items-center gap-2 text-sm sm:gap-3"
                >
                  <span className="text-muted">{label}</span>
                  <span
                    className="bg-ivory block h-2 rounded-full"
                    aria-hidden="true"
                  >
                    <span
                      className="dashboard-chart-bar block h-full rounded-full"
                      style={{ width: `${(count / max) * 100}%` }}
                    />
                  </span>
                  <bdi className="text-midnight font-bold">
                    {numbers.format(count)}
                  </bdi>
                </li>
              );
            })}
        </ul>
      </figure>
    </Card>
  );
}

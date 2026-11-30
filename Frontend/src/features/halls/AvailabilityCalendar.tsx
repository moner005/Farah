import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, ErrorState, LoadingSpinner } from '@/components/ui';
import { cn } from '@/utils/cn';
import {
  civilDate,
  dateKey,
  numbers,
  type LoadState,
  type MonthAvailability,
} from './hallDetails';

const monthFormat = new Intl.DateTimeFormat('ar-SY', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const dayFormat = new Intl.DateTimeFormat('ar-SY', {
  dateStyle: 'full',
  timeZone: 'UTC',
});
const weekdays = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];
const shortWeekdays = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

const statusStyles = {
  available: {
    label: 'متاح',
    color: 'border-success bg-success/10 text-success-strong',
  },
  booked: {
    label: 'محجوز',
    color: 'border-danger/30 bg-danger-soft text-danger',
  },
  blocked: {
    label: 'مغلق',
    color: 'border-gold bg-warning-tint/40 text-warning-text',
  },
  past: {
    label: 'مضى',
    color: 'border-border bg-ivory text-muted line-through',
  },
  unknown: {
    label: 'غير مؤكد',
    color: 'border-border border-dashed text-muted',
  },
};

type Props = {
  month: string;
  today: string;
  state: LoadState<MonthAvailability>;
  selectedDate: string | null;
  onMonthChange: (month: string) => void;
  onSelect: (date: string) => void;
};

export function AvailabilityCalendar({
  month,
  today,
  state,
  selectedDate,
  onMonthChange,
  onSelect,
}: Props) {
  const first = new Date(`${month}T00:00:00Z`);
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const days = civilDate(year, monthIndex + 1, 0).getUTCDate();
  const offset = first.getUTCDay();
  const previous = dateKey(civilDate(year, monthIndex - 1, 1));
  const next =
    year === 9999 && monthIndex === 11
      ? null
      : dateKey(civilDate(year, monthIndex + 1, 1));

  return (
    <section
      aria-labelledby="hall-calendar-title"
      className="border-gold/40 bg-surface shadow-card rounded-card border p-3 sm:p-card"
    >
      <h2 id="hall-calendar-title" className="text-midnight text-3xl font-bold">
        تقويم التوافر
      </h2>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Button
          variant="outline"
          className="size-11 shrink-0 px-0!"
          aria-label="الشهر السابق"
          disabled={previous.slice(0, 7) < today.slice(0, 7)}
          onClick={() => onMonthChange(previous)}
        >
          <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
        </Button>
        <p role="status" className="text-midnight text-center font-bold">
          {monthFormat.format(first)}
        </p>
        <Button
          variant="outline"
          className="size-11 shrink-0 px-0!"
          aria-label="الشهر التالي"
          disabled={!next}
          onClick={() => next && onMonthChange(next)}
        >
          <ChevronLeft aria-hidden="true" className="size-5 shrink-0" />
        </Button>
      </div>
      <table
        aria-label={monthFormat.format(first)}
        className="mt-4 w-full table-fixed border-separate [border-spacing:2px] sm:[border-spacing:5px]"
      >
        <thead>
          <tr>
            {weekdays.map((day, index) => (
              <th
                scope="col"
                className="text-muted pb-2 text-xs font-medium sm:text-sm"
                key={day}
              >
                <span className="sr-only">{day}</span>
                <span aria-hidden="true">{shortWeekdays[index]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
            <tr key={week}>
              {weekdays.map((weekday, column) => {
                const number = week * 7 + column - offset + 1;
                if (number < 1 || number > days) return <td key={weekday} />;
                const date = civilDate(year, monthIndex, number);
                const key = dateKey(date);
                const entry =
                  state.status === 'ready' ? state.data[key] : undefined;
                const status =
                  entry?.status === 'booked'
                    ? 'booked'
                    : key < today
                      ? 'past'
                      : (entry?.status ?? 'unknown');
                const style = statusStyles[status];
                const label = `${dayFormat.format(date)}، ${style.label}`;
                return (
                  <td key={weekday}>
                    {status === 'available' ? (
                      <button
                        type="button"
                        aria-label={label}
                        aria-pressed={selectedDate === key}
                        onClick={() => onSelect(key)}
                        className={cn(
                          'h-10 w-full rounded-lg border font-bold transition-colors hover:border-success-strong aria-pressed:bg-success-strong aria-pressed:text-ivory sm:h-12',
                          style.color,
                        )}
                      >
                        {numbers.format(number)}
                      </button>
                    ) : (
                      <span
                        className={cn(
                          'grid h-10 w-full place-items-center rounded-lg border sm:h-12',
                          style.color,
                        )}
                      >
                        <span aria-hidden="true">{numbers.format(number)}</span>
                        <span className="sr-only">{label}</span>
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul
        aria-label="حالات الأيام"
        className="mt-4 flex flex-wrap gap-x-4 gap-y-2"
      >
        {Object.values(statusStyles).map(({ label, color }) => (
          <li
            key={label}
            className="text-muted flex items-center gap-1.5 text-sm"
          >
            <span
              aria-hidden="true"
              className={cn('size-3 rounded-sm border', color)}
            />
            {label}
          </li>
        ))}
      </ul>
      <div className="mt-5">
        {state.status === 'unavailable' && (
          <p className="text-muted text-sm">
            التوافر غير مؤكد حالياً. لا يمكن اختيار موعد.
          </p>
        )}
        {state.status === 'loading' && (
          <LoadingSpinner label="جارٍ تحميل التوافر" className="text-navy" />
        )}
        {state.status === 'error' && (
          <ErrorState
            title="تعذّر تحميل التوافر"
            action={
              <Button variant="outline" onClick={state.retry}>
                إعادة المحاولة
              </Button>
            }
          />
        )}
        {state.status === 'ready' && !Object.keys(state.data).length && (
          <p className="text-muted text-sm">
            لا توجد مواعيد منشورة لهذا الشهر.
          </p>
        )}
      </div>
    </section>
  );
}

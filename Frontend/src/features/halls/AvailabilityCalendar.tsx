import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, ErrorState, LoadingSpinner } from '@/components/ui';
import { useLocale } from '@/i18n/useLocale';
import { formatNumber } from '@/i18n/messages';
import { cn } from '@/utils/cn';
import {
  civilDate,
  dateKey,
  type LoadState,
  type MonthAvailability,
} from './hallDetails';

const statusStyles = {
  available: {
    label: 'available',
    color: 'border-success bg-success/10 text-success-strong',
  },
  booked: {
    label: 'booked',
    color: 'border-danger/30 bg-danger-soft text-danger',
  },
  blocked: {
    label: 'blocked',
    color: 'border-gold bg-warning-tint/40 text-warning-text',
  },
  past: {
    label: 'past',
    color: 'border-border bg-canvas text-muted line-through',
  },
  unknown: {
    label: 'unknown',
    color: 'border-border border-dashed text-muted',
  },
} as const;
type CalendarStatus = keyof typeof statusStyles;
const arabicWeekdays = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];
const arabicShortWeekdays = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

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
  const { locale, copy } = useLocale();
  const text = copy.calendar;
  const localeTag = locale === 'ar' ? 'ar-SY' : 'en';
  const monthFormat = new Intl.DateTimeFormat(localeTag, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const dayFormat = new Intl.DateTimeFormat(localeTag, {
    dateStyle: 'full',
    timeZone: 'UTC',
  });
  const weekdayFull = new Intl.DateTimeFormat(localeTag, {
    weekday: 'long',
    timeZone: 'UTC',
  });
  const weekdayShort = new Intl.DateTimeFormat(localeTag, {
    weekday: 'short',
    timeZone: 'UTC',
  });
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    if (locale === 'ar') {
      return {
        full: arabicWeekdays[index]!,
        short: arabicShortWeekdays[index]!,
      };
    }
    const weekdayDate = civilDate(2023, 0, index + 1);
    return {
      full: weekdayFull.format(weekdayDate),
      short: weekdayShort.format(weekdayDate),
    };
  });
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
      <h2 id="hall-calendar-title" className="text-heading text-3xl font-bold">
        {text.title}
      </h2>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Button
          variant="outline"
          className="size-11 shrink-0 px-0!"
          aria-label={text.previous}
          disabled={previous.slice(0, 7) < today.slice(0, 7)}
          onClick={() => onMonthChange(previous)}
        >
          {locale === 'ar' ? (
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          ) : (
            <ChevronLeft aria-hidden="true" className="size-5 shrink-0" />
          )}
        </Button>
        <p role="status" className="text-heading text-center font-bold">
          {monthFormat.format(first)}
        </p>
        <Button
          variant="outline"
          className="size-11 shrink-0 px-0!"
          aria-label={text.next}
          disabled={!next}
          onClick={() => next && onMonthChange(next)}
        >
          {locale === 'ar' ? (
            <ChevronLeft aria-hidden="true" className="size-5 shrink-0" />
          ) : (
            <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
          )}
        </Button>
      </div>
      <table
        aria-label={monthFormat.format(first)}
        className="mt-4 w-full table-fixed border-separate [border-spacing:2px] sm:[border-spacing:5px]"
      >
        <thead>
          <tr>
            {weekdays.map((day) => (
              <th
                scope="col"
                className="text-muted pb-2 text-xs font-medium sm:text-sm"
                key={day.full}
              >
                <span className="sr-only">{day.full}</span>
                <span aria-hidden="true">{day.short}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) => (
            <tr key={week}>
              {weekdays.map((weekday, column) => {
                const number = week * 7 + column - offset + 1;
                if (number < 1 || number > days)
                  return <td key={weekday.full} />;
                const date = civilDate(year, monthIndex, number);
                const key = dateKey(date);
                const entry =
                  state.status === 'ready' ? state.data[key] : undefined;
                const status: CalendarStatus =
                  entry?.status === 'booked'
                    ? 'booked'
                    : key < today
                      ? 'past'
                      : (entry?.status ?? 'unknown');
                const style = statusStyles[status];
                const label = `${dayFormat.format(date)}${locale === 'ar' ? '، ' : ', '}${text[style.label]}`;
                return (
                  <td key={weekday.full}>
                    {status === 'available' ? (
                      <button
                        type="button"
                        aria-label={label}
                        aria-pressed={selectedDate === key}
                        onClick={() => onSelect(key)}
                        className={cn(
                          'h-10 w-full rounded-lg border font-bold transition-colors hover:border-success-strong aria-pressed:bg-success-strong aria-pressed:text-on-success sm:h-12',
                          style.color,
                        )}
                      >
                        {formatNumber(number, locale)}
                      </button>
                    ) : (
                      <span
                        className={cn(
                          'grid h-10 w-full place-items-center rounded-lg border sm:h-12',
                          style.color,
                        )}
                      >
                        <span aria-hidden="true">
                          {formatNumber(number, locale)}
                        </span>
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
        aria-label={text.legend}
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
            {text[label]}
          </li>
        ))}
      </ul>
      <div className="mt-5">
        {state.status === 'unavailable' && (
          <p className="text-muted text-sm">{text.unavailable}</p>
        )}
        {state.status === 'loading' && (
          <LoadingSpinner label={text.loading} className="text-action" />
        )}
        {state.status === 'error' && (
          <ErrorState
            title={text.error}
            action={
              <Button variant="outline" onClick={state.retry}>
                {text.retry}
              </Button>
            }
          />
        )}
        {state.status === 'ready' && !Object.keys(state.data).length && (
          <p className="text-muted text-sm">{text.none}</p>
        )}
      </div>
    </section>
  );
}

import { Check, ChevronDown } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useLocale } from '@/i18n/useLocale';
import type { Locale } from '@/i18n/messages';
import { cn } from '@/utils/cn';

const languages = ['ar', 'en'] as const;

function Flag({ locale }: { locale: Locale }) {
  return (
    <span
      aria-hidden="true"
      className={cn('language-flag', `language-flag-${locale}`)}
    >
      {locale === 'ar' && <span>★ ★ ★</span>}
    </span>
  );
}

export function LanguagePicker({ transparent }: { transparent: boolean }) {
  const { locale, setLocale, copy } = useLocale();
  const labels = { ar: copy.common.arabic, en: copy.common.english };
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`${copy.common.language}: ${labels[locale]}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'border-gold hover:bg-gold-champagne/20 inline-flex min-h-11 w-full items-center gap-2.5 rounded-control border px-3 text-sm font-bold transition-colors lg:w-auto',
          transparent && 'focus-visible:outline-gold-champagne',
          open && 'bg-gold-champagne/20',
        )}
      >
        <Flag locale={locale} />
        <span lang={locale}>{labels[locale]}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn('ms-auto size-4 shrink-0', open && 'rotate-180')}
        />
      </button>
      <div
        id={id}
        hidden={!open}
        className="border-gold/35 bg-ivory text-midnight mt-1.5 min-w-36 rounded-control border p-1 lg:absolute lg:inset-e-0 lg:shadow-dialog"
      >
        {languages.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === locale}
            className="hover:bg-gold-champagne/20 aria-pressed:bg-gold-champagne/35 flex min-h-11 w-full items-center gap-2.5 rounded-sm px-2.5 text-sm font-bold"
            onClick={() => {
              setLocale(option);
              close();
            }}
          >
            <Flag locale={option} />
            <span lang={option} dir={option === 'ar' ? 'rtl' : 'ltr'}>
              {labels[option]}
            </span>
            {option === locale && (
              <Check
                aria-hidden="true"
                className="text-gold-dark ms-auto size-4"
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

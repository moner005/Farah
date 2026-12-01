import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { LocaleContext } from './context';
import { getMessages } from './messages';
import type { Locale } from './messages';

const STORAGE_KEY = 'farah-locale';

function readLocale(): Locale {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale);
  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage may be disabled; the in-memory locale still applies.
    }
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.title =
      locale === 'ar'
        ? 'فرح | قاعات الأفراح في اللاذقية'
        : 'Farah | Wedding halls in Latakia';
  }, [locale]);

  const value = useMemo(
    () => ({ locale, setLocale, copy: getMessages(locale) }),
    [locale],
  );
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

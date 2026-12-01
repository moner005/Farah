import { createContext } from 'react';
import type { Locale, LocaleMessages } from './messages';

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  copy: LocaleMessages;
};

export const LocaleContext = createContext<LocaleContextValue | null>(null);

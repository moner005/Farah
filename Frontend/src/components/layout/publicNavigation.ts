import type { Locale } from '@/i18n/messages';

export function getPublicNavigation(locale: Locale) {
  return [
    { to: '/', label: locale === 'ar' ? 'الرئيسية' : 'Home' },
    { to: '/halls', label: locale === 'ar' ? 'القاعات' : 'Halls' },
    { to: '/apply', label: locale === 'ar' ? 'سجّل قاعتك' : 'List your hall' },
  ];
}

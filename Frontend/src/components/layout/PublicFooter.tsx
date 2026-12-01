import { Link } from 'react-router';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useLocale } from '@/i18n/useLocale';
import { getPublicNavigation } from './publicNavigation';

export function PublicFooter() {
  const { locale, copy } = useLocale();
  return (
    <footer className="border-gold/55 bg-midnight border-t text-ivory">
      <Container
        size="wide"
        className="flex flex-col items-start gap-5 py-9 sm:flex-row sm:items-center sm:justify-between sm:py-12"
      >
        <Link
          to="/"
          aria-label={copy.common.brandHome}
          className="inline-flex rounded-sm focus-visible:outline-gold-champagne"
        >
          <BrandLogo placement="footer" decorative />
        </Link>
        <nav
          aria-label={copy.common.footerLinks}
          className="flex flex-wrap gap-x-6"
        >
          {getPublicNavigation(locale).map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="hover:text-gold-champagne inline-flex min-h-11 items-center text-sm font-bold underline-offset-8 transition-colors hover:underline focus-visible:outline-gold-champagne"
            >
              {label}
            </Link>
          ))}
        </nav>
      </Container>
    </footer>
  );
}

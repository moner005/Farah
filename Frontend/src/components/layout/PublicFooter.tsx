import { Link } from 'react-router';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';

const links = [
  { to: '/', label: 'الرئيسية' },
  { to: '/halls', label: 'القاعات' },
  { to: '/apply', label: 'سجّل قاعتك' },
];

export function PublicFooter() {
  return (
    <footer className="border-gold/55 bg-emerald-dark border-t text-ivory">
      <Container
        size="wide"
        className="flex flex-col items-start gap-5 py-9 sm:flex-row sm:items-center sm:justify-between sm:py-12"
      >
        <Link
          to="/"
          aria-label="فرح، الرئيسية"
          className="inline-flex rounded-sm focus-visible:outline-gold-light"
        >
          <BrandLogo placement="footer" decorative />
        </Link>
        <nav aria-label="روابط التذييل" className="flex flex-wrap gap-x-6">
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className="hover:text-gold-light inline-flex min-h-11 items-center text-sm font-bold underline-offset-8 transition-colors hover:underline focus-visible:outline-gold-light"
            >
              {label}
            </Link>
          ))}
        </nav>
      </Container>
    </footer>
  );
}

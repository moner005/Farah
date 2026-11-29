import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/features/auth/session';
import { cn } from '@/utils/cn';

const publicLinks = [
  { to: '/', label: 'الرئيسية' },
  { to: '/halls', label: 'القاعات' },
  { to: '/apply', label: 'سجّل قاعتك' },
];

export function PublicNavbar({ overHero }: { overHero: boolean }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(() => window.scrollY > 16);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const authenticated = session.status === 'authenticated';
  const links = [...publicLinks];
  if (authenticated) {
    links.push(
      { to: '/reservations', label: 'حجوزاتي' },
      { to: '/profile', label: 'الملف الشخصي' },
    );
    if (session.user.role === 'HALL_OWNER') {
      links.push({ to: '/owner', label: 'لوحة صاحب القاعة' });
    }
    if (session.user.role === 'SITE_OWNER') {
      links.push({ to: '/admin', label: 'لوحة إدارة الموقع' });
    }
  } else if (session.status !== 'loading') {
    links.push(
      { to: '/register', label: 'إنشاء حساب' },
      { to: '/login', label: 'تسجيل الدخول' },
    );
  }

  const transparent = overHero && !scrolled && !menuOpen;

  return (
    <header
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          toggleRef.current?.focus();
        }
      }}
      className={cn(
        'sticky top-0 z-30 h-20 border-b transition-[background-color,color,border-color,box-shadow] duration-(--motion-base) ease-luxury',
        overHero && '-mb-20',
        transparent
          ? 'border-gold-light/25 text-ivory'
          : 'border-gold/25 bg-ivory text-emerald-dark shadow-card',
      )}
    >
      <Container
        size="wide"
        className="relative flex h-full items-center justify-between gap-6"
      >
        <NavLink
          to="/"
          end
          aria-label="فرح، الرئيسية"
          onClick={() => setMenuOpen(false)}
          className={cn(
            'shrink-0 rounded-sm',
            transparent && 'focus-visible:outline-gold-light',
          )}
        >
          <BrandLogo
            placement="navbar"
            decorative
            className={
              transparent
                ? 'drop-shadow-[0_1px_4px_rgb(16_55_45/0.75)]'
                : undefined
            }
          />
        </NavLink>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="public-navigation"
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          onClick={() => setMenuOpen(!menuOpen)}
          className={cn(
            'grid size-11 place-items-center rounded-control border border-current lg:hidden',
            transparent && 'focus-visible:outline-gold-light',
          )}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav
          id="public-navigation"
          aria-label="التنقل الرئيسي"
          className={cn(
            'absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] flex-col gap-1 overflow-auto border-b border-gold/25 bg-ivory px-page py-4 shadow-card lg:static lg:flex lg:max-h-none lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-x-5 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none',
            menuOpen ? 'flex' : 'hidden',
          )}
        >
          {links.map(({ to, label }) => (
            <NavLink
              end={to === '/'}
              key={to}
              to={to}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center rounded-control px-3 text-sm font-bold decoration-1 underline-offset-8 transition-colors hover:underline lg:px-1',
                  transparent
                    ? 'hover:text-gold-light focus-visible:outline-gold-light'
                    : 'hover:text-gold-dark',
                  isActive &&
                    (transparent
                      ? 'text-gold-light underline'
                      : 'text-gold-dark underline'),
                  to === '/login' && 'border border-gold px-4 lg:px-4',
                )
              }
            >
              {label}
            </NavLink>
          ))}
          {authenticated && (
            <button
              type="button"
              onClick={() => {
                logout();
                setMenuOpen(false);
                void navigate('/', { replace: true });
              }}
              className={cn(
                'inline-flex min-h-11 items-center rounded-control border border-gold px-4 text-sm font-bold underline-offset-8 hover:underline',
                transparent
                  ? 'focus-visible:outline-gold-light'
                  : 'hover:text-gold-dark',
              )}
            >
              تسجيل الخروج
            </button>
          )}
        </nav>
      </Container>
    </header>
  );
}

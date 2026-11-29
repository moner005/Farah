import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { dashboardForRole } from '@/app/dashboardRoutes';
import { useAuth } from '@/features/auth/session';
import { cn } from '@/utils/cn';

import { publicNavigation } from './publicNavigation';

export function PublicNavbar({ overHero }: { overHero: boolean }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(() => window.scrollY > 16);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 16);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const dismissOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    const dismissAtDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    document.addEventListener('pointerdown', dismissOutside);
    desktop.addEventListener('change', dismissAtDesktop);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      desktop.removeEventListener('change', dismissAtDesktop);
    };
  }, [menuOpen]);

  const authenticated = session.status === 'authenticated';
  const links = [...publicNavigation];
  if (authenticated) {
    links.push(
      { to: '/reservations', label: 'حجوزاتي' },
      { to: '/profile', label: 'الملف الشخصي' },
    );
    const dashboard = dashboardForRole(session.user.role);
    if (dashboard) links.push({ to: dashboard.path, label: dashboard.label });
  } else if (session.status !== 'loading') {
    links.push(
      { to: '/register', label: 'إنشاء حساب' },
      { to: '/login', label: 'تسجيل الدخول' },
    );
  }

  const transparent = overHero && !scrolled && !menuOpen;
  const authRoute =
    location.pathname === '/login' || location.pathname === '/register';

  return (
    <header
      ref={headerRef}
      onBlur={(event) => {
        if (
          menuOpen &&
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setMenuOpen(false);
        }
      }}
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
        <Link
          to="/"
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
        </Link>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="public-navigation"
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          onClick={() => setMenuOpen((open) => !open)}
          className={cn(
            'grid size-11 place-items-center rounded-control border border-current lg:hidden',
            transparent && 'focus-visible:outline-gold-light',
          )}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
        <nav
          id="public-navigation"
          data-open={menuOpen}
          aria-label="التنقل الرئيسي"
          className={cn(
            'public-nav-panel absolute inset-x-page top-[calc(100%+0.5rem)] max-h-[calc(100dvh-6rem)] flex-col gap-1 overflow-auto rounded-card border border-gold/35 bg-ivory p-2 shadow-dialog lg:static lg:flex lg:max-h-none lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-x-4 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none',
            menuOpen ? 'flex' : 'hidden',
          )}
        >
          {links.map(({ to, label }) => (
            <NavLink
              end={to === '/'}
              key={to}
              to={to}
              state={
                authRoute && (to === '/login' || to === '/register')
                  ? location.state
                  : undefined
              }
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'public-nav-link relative inline-flex min-h-11 items-center rounded-control px-3 text-sm font-bold transition-colors lg:px-2',
                  transparent
                    ? 'hover:text-gold-light focus-visible:outline-gold-light'
                    : 'hover:text-gold-dark',
                  isActive &&
                    (transparent
                      ? 'text-gold-light'
                      : 'bg-gold-light/30 text-emerald-dark lg:bg-gold-light/15'),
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

import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Container } from '@/components/ui/Container';
import { cn } from '@/utils/cn';
import { PublicFooter } from './PublicFooter';
import { PublicNavbar } from './PublicNavbar';

export function PublicLayout() {
  const { pathname, key } = useLocation();
  const home = pathname === '/';

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-3 focus:z-50 focus:bg-surface focus:p-3"
      >
        انتقل إلى المحتوى
      </a>
      <PublicNavbar key={key} overHero={home} />
      <main
        id="main-content"
        tabIndex={-1}
        className={cn('flex-1', !home && 'scroll-mt-20')}
      >
        {home ? (
          <Outlet />
        ) : (
          <Container className="py-section">
            <Outlet />
          </Container>
        )}
      </main>
      <PublicFooter />
      <ScrollRestoration />
    </div>
  );
}

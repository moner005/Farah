import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { isDashboardPath } from '@/app/dashboardRoutes';
import { Container } from '@/components/ui/Container';
import { cn } from '@/utils/cn';
import { GoldenCursorTrail } from './GoldenCursorTrail';
import { GoldenThreadTransition } from './GoldenThreadTransition';
import { PublicFooter } from './PublicFooter';
import { PublicNavbar } from './PublicNavbar';
import './publicLayout.css';

export function PublicLayout() {
  const { pathname, hash } = useLocation();
  const home = pathname === '/';
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (!hash) main.current?.focus({ preventScroll: true });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-3 focus:z-50 focus:bg-surface focus:p-3"
      >
        انتقل إلى المحتوى
      </a>
      <PublicNavbar key={pathname} overHero={home} />
      <main
        ref={main}
        id="main-content"
        tabIndex={-1}
        className={cn('page-main flex-1', !home && 'page-canvas scroll-mt-20')}
      >
        {home ? (
          <Outlet />
        ) : (
          <>
            <div
              id="route-thread-background"
              className="route-thread-background"
              aria-hidden="true"
            />
            <Container className="py-page-block">
              <div key={pathname} className="page-arrival min-w-0">
                <Outlet />
              </div>
            </Container>
          </>
        )}
      </main>
      <GoldenThreadTransition />
      {!isDashboardPath(pathname) && (
        <GoldenCursorTrail key={`cursor:${pathname}`} />
      )}
      <PublicFooter />
      <ScrollRestoration />
    </div>
  );
}

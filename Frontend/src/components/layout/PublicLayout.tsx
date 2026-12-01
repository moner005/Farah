import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { Container } from '@/components/ui/Container';
import { cn } from '@/utils/cn';
import { useLocale } from '@/i18n/useLocale';
import { GoldenThreadTransition } from './GoldenThreadTransition';
import { PublicFooter } from './PublicFooter';
import { PublicNavbar } from './PublicNavbar';
import './publicLayout.css';

export function PublicLayout() {
  const { copy } = useLocale();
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
        {copy.common.skipToContent}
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
      <PublicFooter />
      <ScrollRestoration />
    </div>
  );
}

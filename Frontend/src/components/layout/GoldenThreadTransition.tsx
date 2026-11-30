import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { isDashboardPath } from '@/app/dashboardRoutes';
import { playGoldenThreads } from './goldenThreads';

export function GoldenThreadTransition() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (isDashboardPath(pathname)) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;

    const host = document.getElementById(
      pathname === '/' ? 'hero-thread-background' : 'route-thread-background',
    );
    if (!host) return;

    return playGoldenThreads(host, motion);
  }, [pathname]);

  return null;
}

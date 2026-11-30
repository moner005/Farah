import type { Role } from '@/api/authContract';
import { dashboardForRole } from '@/app/dashboardRoutes';

export function authDestination(role: Role, state: unknown) {
  const dashboard = dashboardForRole(role);
  if (dashboard) return dashboard.path;

  if (typeof state === 'object' && state !== null && 'from' in state) {
    const from = state.from;
    if (
      typeof from === 'object' &&
      from !== null &&
      'pathname' in from &&
      typeof from.pathname === 'string' &&
      /^\/(?:apply|checkout|profile|reservations(?:\/[^/\\?#]+)?)$/.test(
        from.pathname,
      )
    ) {
      return {
        pathname: from.pathname,
        search:
          'search' in from &&
          typeof from.search === 'string' &&
          from.search.startsWith('?')
            ? from.search
            : '',
        hash:
          'hash' in from &&
          typeof from.hash === 'string' &&
          from.hash.startsWith('#')
            ? from.hash
            : '',
      };
    }
  }

  return '/';
}

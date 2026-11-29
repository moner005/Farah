import type { Role } from '@/api/authContract';

export function authDestination(role: Role, state: unknown) {
  if (role === 'HALL_OWNER') return '/owner';
  if (role === 'SITE_OWNER') return '/admin';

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

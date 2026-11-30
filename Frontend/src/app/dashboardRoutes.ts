import { matchPath } from 'react-router';
import type { Role } from '@/api/authContract';

export const dashboardRoutes = {
  HALL_OWNER: { path: '/owner', label: 'لوحة صاحب القاعة' },
  SITE_OWNER: { path: '/admin', label: 'لوحة إدارة الموقع' },
} as const;

export function dashboardForRole(role: Role) {
  return role === 'CUSTOMER' ? undefined : dashboardRoutes[role];
}

export function isDashboardPath(pathname: string) {
  return Object.values(dashboardRoutes).some(({ path }) =>
    matchPath(`${path}/*`, pathname),
  );
}

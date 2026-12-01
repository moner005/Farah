import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@/api/authContract';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Card } from '@/components/ui/Card';
import { canAccessRole, useAuth } from '@/features/auth/session';
import { ForbiddenPage } from '@/pages/RoutePages';
import { useLocale } from '@/i18n/useLocale';

export function RequireAccess({ role }: { role?: Role }) {
  const { copy } = useLocale();
  const { session } = useAuth();
  const location = useLocation();

  switch (session.status) {
    case 'loading':
      return (
        <Card variant="outlined" className="mx-auto max-w-md">
          <LoadingSpinner
            size="lg"
            label={copy.access.checking}
            className="text-action"
          />
        </Card>
      );
    case 'error':
    case 'anonymous':
      return (
        <Navigate
          to="/login"
          replace
          state={{
            from: {
              pathname: location.pathname,
              search: location.search,
              hash: location.hash,
            },
          }}
        />
      );
    case 'authenticated':
      return !canAccessRole(session.user.role, role) ? (
        <ForbiddenPage />
      ) : (
        <Outlet />
      );
  }
}

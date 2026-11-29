import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SessionContext, type Role } from '@/features/auth/session';
import { ForbiddenPage, RouteErrorPage } from '@/pages/RoutePages';

export function RequireAccess({ role }: { role?: Role }) {
  const session = useContext(SessionContext);
  const location = useLocation();

  switch (session.status) {
    case 'unavailable':
      return (
        <ForbiddenPage description="الوصول إلى هذه الصفحة غير متاح حالياً." />
      );
    case 'loading':
      return <LoadingSpinner size="lg" />;
    case 'error':
      return <RouteErrorPage />;
    case 'anonymous':
      return <Navigate to="/login" replace state={{ from: location }} />;
    case 'authenticated':
      return role && !session.roles.includes(role) ? (
        <ForbiddenPage />
      ) : (
        <Outlet />
      );
  }
}

import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { LoginPage, RegisterPage } from '@/features/auth/AuthPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HallDetailsPage } from '@/pages/HallDetailsPage';
import { HallsPage } from '@/pages/HallsPage';
import { HallOwnerApplicationPage } from '@/pages/HallOwnerApplicationPage';
import { Home } from '@/pages/Home';
import { ProfilePage } from '@/pages/ProfilePage';
import {
  ReservationDetailsPage,
  ReservationsPage,
} from '@/pages/ReservationsPages';
import {
  ForbiddenPage,
  NotFoundPage,
  RouteErrorPage,
} from '@/pages/RoutePages';
import { RequireAccess } from './RequireAccess';
import { dashboardRoutes } from './dashboardRoutes';

const OwnerDashboard = lazy(() =>
  import('@/features/dashboard/OwnerDashboard').then(({ OwnerDashboard }) => ({
    default: OwnerDashboard,
  })),
);
const SiteDashboard = lazy(() =>
  import('@/features/dashboard/SiteDashboard').then(({ SiteDashboard }) => ({
    default: SiteDashboard,
  })),
);

function ArabicPage({ children }: { children: ReactNode }) {
  return (
    <div lang="ar" dir="rtl">
      {children}
    </div>
  );
}

const router = createBrowserRouter([
  {
    Component: PublicLayout,
    children: [
      {
        Component: Outlet,
        ErrorBoundary: RouteErrorPage,
        children: [
          { index: true, Component: Home },
          { path: 'halls', Component: HallsPage },
          {
            path: 'halls/:hallId',
            Component: HallDetailsPage,
          },
          { path: 'login', Component: LoginPage },
          { path: 'register', Component: RegisterPage },
          {
            path: 'apply',
            Component: HallOwnerApplicationPage,
          },
          {
            element: <RequireAccess />,
            children: [
              {
                path: 'profile',
                element: (
                  <ArabicPage>
                    <ProfilePage />
                  </ArabicPage>
                ),
              },
              {
                path: 'checkout',
                Component: CheckoutPage,
              },
            ],
          },
          {
            element: <RequireAccess role="CUSTOMER" />,
            children: [
              {
                path: 'reservations',
                Component: ReservationsPage,
              },
              {
                path: 'reservations/:id',
                Component: ReservationDetailsPage,
              },
            ],
          },
          {
            element: <RequireAccess role="HALL_OWNER" />,
            children: [
              {
                path: `${dashboardRoutes.HALL_OWNER.path}/*`,
                element: (
                  <ArabicPage>
                    <Suspense
                      fallback={
                        <LoadingSpinner label="جارٍ تحميل لوحة صاحب القاعة" />
                      }
                    >
                      <OwnerDashboard />
                    </Suspense>
                  </ArabicPage>
                ),
              },
            ],
          },
          {
            element: <RequireAccess role="SITE_OWNER" />,
            children: [
              {
                path: `${dashboardRoutes.SITE_OWNER.path}/*`,
                element: (
                  <ArabicPage>
                    <Suspense
                      fallback={
                        <LoadingSpinner label="جارٍ تحميل لوحة إدارة الموقع" />
                      }
                    >
                      <SiteDashboard />
                    </Suspense>
                  </ArabicPage>
                ),
              },
            ],
          },
          { path: '403', element: <ForbiddenPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { LoginPage, RegisterPage } from '@/features/auth/AuthPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { HallDetailsPage } from '@/pages/HallDetailsPage';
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
  PlaceholderPage,
  RouteErrorPage,
} from '@/pages/RoutePages';
import { RequireAccess } from './RequireAccess';

const router = createBrowserRouter([
  {
    Component: PublicLayout,
    children: [
      {
        Component: Outlet,
        ErrorBoundary: RouteErrorPage,
        children: [
          { index: true, Component: Home },
          { path: 'halls', element: <PlaceholderPage title="قاعات الأفراح" /> },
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
                Component: ProfilePage,
              },
              {
                path: 'checkout',
                Component: CheckoutPage,
              },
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
                path: 'owner/*',
                element: <PlaceholderPage title="لوحة صاحب القاعة" />,
              },
            ],
          },
          {
            element: <RequireAccess role="SITE_OWNER" />,
            children: [
              {
                path: 'admin/*',
                element: <PlaceholderPage title="لوحة إدارة الموقع" />,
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

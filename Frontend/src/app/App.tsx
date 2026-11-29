import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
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
          {
            index: true,
            element: (
              <PlaceholderPage
                title="فرح"
                description="مساحتكم لحجز قاعات الأفراح في اللاذقية"
              />
            ),
          },
          { path: 'halls', element: <PlaceholderPage title="قاعات الأفراح" /> },
          {
            path: 'halls/:hallId',
            element: <PlaceholderPage title="تفاصيل القاعة" />,
          },
          { path: 'login', element: <PlaceholderPage title="تسجيل الدخول" /> },
          { path: 'register', element: <PlaceholderPage title="إنشاء حساب" /> },
          {
            path: 'apply',
            element: <PlaceholderPage title="طلب الانضمام لأصحاب القاعات" />,
          },
          {
            element: <RequireAccess />,
            children: [
              {
                path: 'profile',
                element: <PlaceholderPage title="الملف الشخصي" />,
              },
              {
                path: 'checkout',
                element: <PlaceholderPage title="الحجز والدفع" />,
              },
              {
                path: 'reservations',
                element: <PlaceholderPage title="حجوزاتي" />,
              },
              {
                path: 'reservations/:id',
                element: <PlaceholderPage title="تفاصيل الحجز" />,
              },
            ],
          },
          {
            element: <RequireAccess role="hall-owner" />,
            children: [
              {
                path: 'owner/*',
                element: <PlaceholderPage title="لوحة صاحب القاعة" />,
              },
            ],
          },
          {
            element: <RequireAccess role="site-owner" />,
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
  return <RouterProvider router={router} />;
}

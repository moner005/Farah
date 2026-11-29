import { NavLink, Outlet } from 'react-router';
import { Container } from '@/components/ui/Container';
import { cn } from '@/utils/cn';

const links = [
  { to: '/', label: 'الرئيسية' },
  { to: '/halls', label: 'القاعات' },
  { to: '/login', label: 'تسجيل الدخول' },
  { to: '/register', label: 'إنشاء حساب' },
  { to: '/apply', label: 'طلب الانضمام' },
];

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
      >
        انتقل إلى المحتوى
      </a>
      <header className="border-border bg-surface border-b">
        <Container className="flex flex-wrap items-center justify-between gap-x-7 gap-y-1 py-4">
          <NavLink
            to="/"
            className="font-heading text-emerald-dark text-3xl font-bold"
          >
            فرح
          </NavLink>
          <nav
            aria-label="التنقل الرئيسي"
            className="flex flex-wrap gap-x-5 gap-y-1"
          >
            {links.map(({ to, label }) => (
              <NavLink
                end
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'hover:text-emerald-dark inline-flex min-h-11 items-center text-sm font-bold',
                    isActive
                      ? 'text-emerald-dark underline underline-offset-4'
                      : 'text-muted',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </Container>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1">
        <Container className="py-section">
          <Outlet />
        </Container>
      </main>
      <footer className="border-border bg-surface border-t">
        <Container className="text-muted py-5">فرح</Container>
      </footer>
    </div>
  );
}

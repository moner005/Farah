import { Button, EmptyState, ErrorState } from '@/components/ui';
import type { LoadState } from '@/features/halls/hallDetails';
import { ForbiddenPage } from '@/pages/RoutePages';
import { DashboardSkeleton } from './DashboardLayout';
import { isDashboardForbidden } from './useDashboardRequests';

export function SiteResourceFeedback({
  state,
  label,
  empty,
}: {
  state: LoadState<unknown>;
  label: string;
  empty?: string;
}) {
  if (state.status === 'loading')
    return <DashboardSkeleton label={`جارٍ تحميل ${label}`} />;
  if (state.status === 'error') {
    if (isDashboardForbidden(state.error)) return <ForbiddenPage />;
    return (
      <ErrorState
        title={`تعذّر تحميل ${label}`}
        action={
          <Button variant="outline" onClick={state.retry}>
            إعادة المحاولة
          </Button>
        }
      />
    );
  }
  if (state.status === 'ready' && empty) return <EmptyState title={empty} />;
  return null;
}

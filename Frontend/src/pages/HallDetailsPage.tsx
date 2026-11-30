import { useCallback } from 'react';
import { useParams } from 'react-router';
import { hallsApi } from '@/api/halls';
import { ApiError } from '@/api/transport';
import { HallDetailsView } from '@/features/halls/HallDetailsView';
import { hallDetailsProps } from '@/features/halls/hallPresentation';
import { useHallResource } from '@/features/halls/useHallResource';
import { NotFoundPage } from './RoutePages';

export function HallDetailsPage() {
  const { hallId } = useParams<'hallId'>();
  if (
    !hallId ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(hallId)
  ) {
    return <NotFoundPage />;
  }

  const id = hallId.toLowerCase();
  return <PublishedHallPage key={id} hallId={id} />;
}

function PublishedHallPage({ hallId }: { hallId: string }) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      try {
        return hallDetailsProps(await hallsApi.details(hallId, signal));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    [hallId],
  );
  const details = useHallResource(hallId, load);
  if (details.status === 'ready' && !details.data) return <NotFoundPage />;
  return <HallDetailsView hallId={hallId} details={details} />;
}

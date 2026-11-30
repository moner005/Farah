import { useParams } from 'react-router';
import { HallDetailsView } from '@/features/halls/HallDetailsView';
import { NotFoundPage } from './RoutePages';

export function HallDetailsPage() {
  const { hallId } = useParams<'hallId'>();
  if (!hallId) return <NotFoundPage />;

  // The verified API currently exposes health only.
  return (
    <HallDetailsView
      key={hallId}
      hallId={hallId}
      details={{ status: 'unavailable' }}
    />
  );
}

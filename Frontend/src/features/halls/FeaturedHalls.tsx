import { ArrowLeft, ArrowRight, ImageOff } from 'lucide-react';
import { Link } from 'react-router';
import { RoyalDivider } from '@/components/ui/RoyalDivider';
import {
  Container,
  ErrorState,
  LoadingSpinner,
  Skeleton,
} from '@/components/ui';
import { HallCard, type HallCardProps } from './HallCard';
import { hallsApi } from '@/api/halls';
import { useLocale } from '@/i18n/useLocale';
import { hallCardProps } from './hallPresentation';
import { useHallResource } from './useHallResource';

type FeaturedHallsState =
  | { status: 'unavailable' }
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; halls: readonly (HallCardProps & { id: string })[] };

function FeaturedNotice({ children }: { children: string }) {
  return (
    <div className="border-gold/35 bg-canvas flex w-fit max-w-full items-center gap-3 rounded-control border px-4 py-2.5">
      <ImageOff aria-hidden="true" className="text-gold-dark size-4 shrink-0" />
      <p className="text-muted text-sm leading-6">{children}</p>
    </div>
  );
}

function FeaturedHallsContent({ state }: { state: FeaturedHallsState }) {
  const { copy } = useLocale();
  switch (state.status) {
    case 'unavailable':
      return <FeaturedNotice>{copy.home.unavailable}</FeaturedNotice>;
    case 'loading':
      return (
        <div>
          <LoadingSpinner
            className="text-action mb-4"
            label={copy.home.loading}
          />
          <div
            aria-hidden="true"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="aspect-[4/3]" />
            ))}
          </div>
        </div>
      );
    case 'error':
      return (
        <ErrorState
          title={copy.home.loadError}
          action={
            <button
              type="button"
              onClick={state.retry}
              className="text-action min-h-11 px-3 font-bold underline underline-offset-4"
            >
              {copy.home.retry}
            </button>
          }
        />
      );
    case 'ready':
      return state.halls.length ? (
        <>
          {state.halls.map(({ id, ...hall }) => (
            <HallCard key={id} {...hall} />
          ))}
        </>
      ) : (
        <FeaturedNotice>{copy.home.noneFeatured}</FeaturedNotice>
      );
  }
}

function loadPublished(signal: AbortSignal) {
  return hallsApi.list('', signal);
}

export function FeaturedHalls() {
  const { copy, locale } = useLocale();
  const resource = useHallResource('', loadPublished);
  const state: FeaturedHallsState =
    resource.status === 'ready'
      ? {
          status: 'ready',
          halls: resource.data
            .slice(0, 3)
            .map((hall) => ({ id: hall.id, ...hallCardProps(hall) })),
        }
      : resource;
  return (
    <section
      className="home-featured bg-canvas relative isolate overflow-clip py-section"
      aria-labelledby="featured-halls-title"
    >
      <div aria-hidden="true" className="home-featured-arch home-parallax" />
      <Container size="wide">
        <div
          data-reveal="start"
          className="border-gold/40 mb-6 flex flex-col items-start justify-between gap-5 border-b pb-6 sm:flex-row sm:items-end sm:pb-8"
        >
          <div>
            <RoyalDivider className="mb-5" />
            <h2
              id="featured-halls-title"
              className="text-heading text-4xl leading-tight font-bold text-balance sm:text-5xl lg:text-6xl"
            >
              {copy.home.featuredTitle}
            </h2>
          </div>
          <Link
            to="/halls"
            className="home-cta text-action border-action/60 hover:bg-navy hover:text-ivory focus-visible:outline-gold-dark inline-flex min-h-11 shrink-0 items-center gap-3 rounded-control border px-5 font-bold"
          >
            {copy.home.allHalls}
            {locale === 'ar' ? (
              <ArrowLeft aria-hidden="true" className="size-4" />
            ) : (
              <ArrowRight aria-hidden="true" className="size-4" />
            )}
          </Link>
        </div>
        <div
          data-reveal="stagger"
          className={
            state.status === 'ready' && state.halls.length
              ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
              : undefined
          }
        >
          <FeaturedHallsContent state={state} />
        </div>
      </Container>
    </section>
  );
}

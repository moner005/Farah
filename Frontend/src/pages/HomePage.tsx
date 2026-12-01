import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/ui/Container';
import { useLocale } from '@/i18n/useLocale';

const motionQuery = '(prefers-reduced-motion: reduce)';
const heroPreviewSeconds = 4.5;

function subscribeToMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

export function HomePage() {
  const { locale, copy } = useLocale();
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    prefersReducedMotion,
  );
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <section
      aria-labelledby="hero-title"
      className="home-hero relative isolate grid min-h-svh place-items-center overflow-hidden pt-28 pb-24 text-center text-ivory sm:pt-32 sm:pb-28"
    >
      <div aria-hidden="true" className="hero-arches absolute inset-0" />
      {!reducedMotion && !videoFailed && (
        <video
          src="/videos/hero.mp4"
          autoPlay
          muted
          playsInline
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover"
          onTimeUpdate={({ currentTarget: video }) => {
            if (video.currentTime >= heroPreviewSeconds) video.pause();
          }}
          onError={() => setVideoFailed(true)}
        />
      )}
      <div
        id="hero-thread-background"
        aria-hidden="true"
        className="hero-overlay absolute inset-0"
      />
      <Container size="wide" className="hero-content relative">
        <div
          aria-hidden="true"
          className="text-gold-champagne mx-auto mb-7 flex items-center justify-center gap-3 sm:mb-9"
        >
          <span className="h-px w-12 bg-current opacity-60" />
          <span className="size-2 rotate-45 border border-current" />
          <span className="h-px w-12 bg-current opacity-60" />
        </div>
        <h1
          id="hero-title"
          className="hero-title flex flex-wrap items-center justify-center gap-x-[0.25em] gap-y-2 text-[clamp(2.75rem,7.1vw,6.5rem)] leading-[1.13] font-normal"
        >
          {locale === 'ar' ? (
            <>
              <span className="basis-full whitespace-nowrap sm:basis-auto">
                {copy.home.heroFirst}
              </span>
              <img
                src="/images/logo-arabic.png"
                width={402}
                height={252}
                alt={copy.home.heroLogoAlt}
                className="hero-title-logo h-[clamp(3.5rem,7vw,6rem)] w-auto shrink-0 object-contain"
              />
              <span className="whitespace-nowrap">{copy.home.heroLast}</span>
            </>
          ) : (
            <span className="max-w-[14ch] text-balance">
              {copy.home.heroHeadline}
            </span>
          )}
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-base leading-[1.85] font-normal text-pretty sm:mt-7 sm:text-lg">
          {copy.home.intro}
        </p>
        <Link
          to="/halls"
          className="gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne mt-8 inline-flex min-h-13 items-center justify-center gap-4 rounded-control px-8 py-3 text-base leading-snug font-medium transition-colors duration-(--motion-base) focus-visible:outline-gold-champagne sm:mt-10 sm:text-lg"
        >
          {copy.home.browseHalls}
          {locale === 'ar' ? (
            <ArrowLeft aria-hidden="true" className="size-5" />
          ) : (
            <ArrowRight aria-hidden="true" className="size-5" />
          )}
        </Link>
      </Container>
    </section>
  );
}

import { ArrowLeft, Pause, Play } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/ui/Container';

const motionQuery = '(prefers-reduced-motion: reduce)';

function subscribeToMotion(onChange: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

export function HomePage() {
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    prefersReducedMotion,
  );
  const [videoFailed, setVideoFailed] = useState(false);
  const [canPlay, setCanPlay] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  async function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    try {
      await video.play();
    } catch {
      setPlaying(false);
    }
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="home-hero relative isolate grid min-h-svh place-items-center overflow-hidden pt-28 pb-24 text-center text-ivory sm:pt-32 sm:pb-28"
    >
      <div aria-hidden="true" className="hero-arches absolute inset-0" />
      {!reducedMotion && !videoFailed && (
        <video
          ref={videoRef}
          src="/videos/hero.mp4"
          autoPlay
          muted
          playsInline
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover"
          onCanPlay={() => setCanPlay(true)}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onError={() => setVideoFailed(true)}
        />
      )}
      <div aria-hidden="true" className="hero-overlay absolute inset-0" />
      <Container size="wide" className="hero-content relative">
        <div
          aria-hidden="true"
          className="text-gold-light mx-auto mb-7 flex items-center justify-center gap-3 sm:mb-9"
        >
          <span className="h-px w-12 bg-current opacity-60" />
          <span className="size-2 rotate-45 border border-current" />
          <span className="h-px w-12 bg-current opacity-60" />
        </div>
        <h1
          id="hero-title"
          className="mx-auto max-w-[14ch] text-[clamp(3.15rem,9vw,8.25rem)] leading-[1.15] font-bold text-balance sm:max-w-none"
        >
          لأن لكل فرحة حكاية
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-lg leading-loose text-pretty sm:mt-7 sm:text-xl">
          اكتشف أجمل قاعات الأفراح في اللاذقية، واختر المكان الذي يليق بليلة
          عمرك.
        </p>
        <Link
          to="/halls"
          className="bg-gold-light text-emerald-dark hover:bg-ivory mt-8 inline-flex min-h-13 items-center justify-center gap-4 rounded-control px-8 py-3 text-lg font-bold transition-colors duration-(--motion-base) focus-visible:outline-gold-light sm:mt-10"
        >
          تصفّح القاعات
          <ArrowLeft aria-hidden="true" className="size-5" />
        </Link>
      </Container>
      {!reducedMotion && !videoFailed && canPlay && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'إيقاف الفيديو مؤقتاً' : 'تشغيل الفيديو'}
          className="border-gold-light/70 bg-emerald-dark/85 text-gold-light hover:bg-emerald-dark absolute inset-e-page bottom-6 z-10 grid size-11 place-items-center rounded-full border transition-colors focus-visible:outline-gold-light"
        >
          {playing ? (
            <Pause aria-hidden="true" className="size-5" />
          ) : (
            <Play aria-hidden="true" className="size-5" />
          )}
        </button>
      )}
    </section>
  );
}

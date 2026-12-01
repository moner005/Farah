import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleCheck,
  MapPin,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Container } from '@/components/ui/Container';
import { formatNumber } from '@/i18n/messages';
import { useLocale } from '@/i18n/useLocale';
import { RoyalDivider } from '@/components/ui/RoyalDivider';
import { FeaturedHalls } from '@/features/halls/FeaturedHalls';
import { HomePage } from './HomePage';
import './home.css';

function HowItWorks() {
  const { copy, locale } = useLocale();
  const steps = [
    {
      number: 1,
      title: copy.home.stepChoose,
      description: copy.home.stepChooseDescription,
      Icon: MapPin,
    },
    {
      number: 2,
      title: copy.home.stepDate,
      description: copy.home.stepDateDescription,
      Icon: CalendarDays,
    },
    {
      number: 3,
      title: copy.home.stepConfirm,
      description: copy.home.stepConfirmDescription,
      Icon: CircleCheck,
    },
  ];
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="home-journey bg-midnight text-ivory relative isolate overflow-clip py-section"
    >
      <div aria-hidden="true" className="home-journey-pattern home-parallax" />
      <Container size="wide">
        <div data-reveal="start" className="mb-10 max-w-2xl md:mb-14">
          <RoyalDivider onDark className="mb-6" />
          <h2
            id="how-it-works-title"
            className="text-4xl leading-tight font-bold text-balance sm:text-5xl lg:text-6xl"
          >
            {copy.home.howTitle}
          </h2>
        </div>
        <ol
          className="home-journey-list m-0 grid list-none md:grid-cols-3"
          role="list"
        >
          {steps.map(({ number, title, description, Icon }) => (
            <li
              key={number}
              data-reveal="up"
              className="home-step relative grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-6 md:grid-cols-1 md:pe-8 lg:pe-14"
            >
              <span
                aria-hidden="true"
                className="home-step-icon relative grid place-items-center rounded-full"
              >
                <Icon className="size-6" />
                <span className="home-step-number absolute grid place-items-center rounded-full font-bold">
                  {formatNumber(number, locale)}
                </span>
              </span>
              <div>
                <h3 className="text-ivory text-2xl leading-snug font-bold sm:text-3xl">
                  {title}
                </h3>
                <p className="text-ivory/85 mt-2 max-w-xs text-base leading-7 sm:text-lg">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

function HallOwnerSection() {
  const { copy, locale } = useLocale();
  return (
    <section
      aria-labelledby="hall-owner-title"
      className="border-gold/25 py-section bg-canvas overflow-x-clip border-t"
    >
      <Container size="wide">
        <div
          data-reveal="end"
          className="home-owner-panel bg-midnight border-gold/60 relative isolate grid items-center gap-7 overflow-clip rounded-card border px-[clamp(1.5rem,6vw,5rem)] py-[clamp(3rem,7vw,6rem)] md:grid-cols-[1fr_auto] md:gap-10"
        >
          <div
            aria-hidden="true"
            className="home-owner-arch home-parallax absolute inset-0 -z-10"
          />
          <div className="max-w-2xl">
            <RoyalDivider onDark className="mb-5" />
            <h2
              id="hall-owner-title"
              className="text-ivory text-4xl leading-tight font-bold text-balance sm:text-5xl lg:text-6xl"
            >
              {copy.home.ownerTitle}
            </h2>
            <p className="text-ivory/90 mt-4 max-w-md text-lg leading-8">
              {copy.home.ownerDescription}
            </p>
          </div>
          <Link
            to="/apply"
            className="home-cta gold-shimmer bg-gold-royal text-midnight hover:bg-gold-champagne inline-flex min-h-12 w-fit items-center justify-center gap-3 rounded-control px-6 font-bold duration-(--motion-base) ease-luxury focus-visible:outline-gold-champagne"
          >
            {copy.common.apply}
            {locale === 'ar' ? (
              <ArrowLeft aria-hidden="true" className="size-4" />
            ) : (
              <ArrowRight aria-hidden="true" className="size-4" />
            )}
          </Link>
        </div>
      </Container>
    </section>
  );
}

export function Home() {
  const sections = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = sections.current;
    if (!root || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.08) continue;
          entry.target.setAttribute('data-entered', '');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -32px', threshold: 0.08 },
    );

    root
      .querySelectorAll('[data-reveal]')
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <HomePage />
      <div ref={sections}>
        <FeaturedHalls />
        <HowItWorks />
        <HallOwnerSection />
      </div>
    </>
  );
}

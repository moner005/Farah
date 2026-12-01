import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Images,
  LayoutDashboard,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui';
import {
  AccountBanner,
  ApplicationStatus,
} from '@/features/account/AccountSections';
import { OwnerApplicationForm } from '@/features/account/OwnerApplicationForm';
import { useOwnerApplication } from '@/features/account/useOwnerApplication';
import { useAuth } from '@/features/auth/session';
import { useLocale } from '@/i18n/useLocale';
import '@/features/account/account.css';

const benefitIcons = [Images, CalendarDays, LayoutDashboard] as const;

export function HallOwnerApplicationPage() {
  const { locale, copy } = useLocale();
  const text = copy.application;
  const { session } = useAuth();
  const { state, refresh } = useOwnerApplication();
  const loading = session.status === 'loading';
  const headingLogo = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const logo = headingLogo.current;
    if (!logo || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || entry.intersectionRatio < 0.35) return;
        logo.dataset.visible = '';
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(logo);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-7 sm:space-y-9">
      <AccountBanner
        titleClassName="owner-application-heading text-[clamp(2.15rem,5.1vw,3.75rem)] leading-[1.25] font-normal text-balance"
        title={
          locale === 'ar' ? (
            <>
              <span className="whitespace-nowrap">
                انضم إلى{' '}
                <img
                  ref={headingLogo}
                  src="/images/logo-arabic.png"
                  width={402}
                  height={252}
                  alt="فرح"
                  className="owner-application-logo mx-[0.1em] inline-block h-[0.98em] w-auto object-contain align-[-0.14em]"
                />
              </span>{' '}
              بصفتك صاحب قاعة
            </>
          ) : (
            text.headline
          )
        }
      >
        {text.banner}
      </AccountBanner>

      <section aria-labelledby="owner-benefits-title" className="scroll-reveal">
        <h2
          id="owner-benefits-title"
          className="text-midnight mb-4 text-3xl font-bold sm:text-4xl"
        >
          {text.benefitsTitle}
        </h2>
        <ul className="border-gold/40 bg-surface grid overflow-hidden rounded-card border sm:grid-cols-3">
          {text.benefits.map(({ title, description }, index) => {
            const Icon = benefitIcons[index]!;
            return (
              <li
                key={title}
                className={
                  index > 0
                    ? 'border-gold/25 border-t p-card sm:border-s sm:border-t-0'
                    : 'p-card'
                }
              >
                <Icon
                  aria-hidden="true"
                  className="text-gold-dark mb-4 size-6"
                />
                <h3 className="text-midnight text-2xl font-bold">{title}</h3>
                <p className="text-muted mt-2 leading-7">{description}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.5fr)]">
        <section
          id="owner-application-form"
          aria-labelledby="owner-application-title"
          className="scroll-reveal scroll-mt-24"
        >
          <Card variant="elevated">
            <h2
              id="owner-application-title"
              className="text-midnight text-3xl font-bold"
            >
              {text.formTitle}
            </h2>
            {loading && (
              <p role="status" className="text-muted mt-4">
                {text.checkingSession}
              </p>
            )}
            {!loading && session.status !== 'authenticated' && (
              <div className="mt-4 space-y-2">
                <p className="text-muted">{text.loginRequired}</p>
                <Link
                  to="/login"
                  state={{
                    from: {
                      pathname: '/apply',
                      search: '',
                      hash: '#owner-application-form',
                    },
                  }}
                  className="text-navy inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
                >
                  {text.login}{' '}
                  {locale === 'ar' ? (
                    <ArrowLeft aria-hidden="true" className="size-4" />
                  ) : (
                    <ArrowRight aria-hidden="true" className="size-4" />
                  )}
                </Link>
              </div>
            )}
            {session.status === 'authenticated' &&
              (session.user.role === 'CUSTOMER' ? (
                <OwnerApplicationForm
                  key={session.user.id}
                  account={session.user}
                  accessToken={session.accessToken}
                  state={state}
                  refresh={refresh}
                />
              ) : (
                <p className="text-muted mt-4">
                  {session.user.role === 'HALL_OWNER'
                    ? text.ownerMessage
                    : text.customerOnly}
                </p>
              ))}
          </Card>
        </section>
        <ApplicationStatus state={state} refresh={refresh} locale={locale} />
      </div>
    </div>
  );
}

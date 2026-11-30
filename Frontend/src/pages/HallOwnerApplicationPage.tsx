import { ArrowLeft, CalendarDays, Images, LayoutDashboard } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { requestJson } from '@/api/transport';
import { Button, Card, Input } from '@/components/ui';
import {
  AccountBanner,
  ApplicationStatus,
} from '@/features/account/AccountSections';
import { useAuth } from '@/features/auth/session';
import '@/features/account/account.css';

const benefits = [
  {
    title: 'اعرض قاعتك',
    description: 'عرّف الزوّار بصور القاعة وتفاصيلها والخدمات التي تقدّمها.',
    Icon: Images,
  },
  {
    title: 'نظّم مواعيدك',
    description: 'حدّد الأيام المتاحة لاستقبال الحجوزات.',
    Icon: CalendarDays,
  },
  {
    title: 'تابع حجوزاتك',
    description: 'اطّلع على الحجوزات والتقارير الشهرية من لوحة القاعة.',
    Icon: LayoutDashboard,
  },
];

export function HallOwnerApplicationPage() {
  const { session } = useAuth();
  const account = session.status === 'authenticated' ? session.user : null;
  const token = session.status === 'authenticated' ? session.accessToken : '';
  const [application, setApplication] = useState<{
    status: string;
    reason: string | null;
  } | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const loading = session.status === 'loading';
  const headingLogo = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    requestJson(
      'hall-owner/applications/me',
      (value) => {
        if (!value || typeof value !== 'object' || !('application' in value))
          return;
        const app = value.application;
        if (app === null) return { application: null };
        if (
          !app ||
          typeof app !== 'object' ||
          !('status' in app) ||
          typeof app.status !== 'string' ||
          !('reason' in app) ||
          !(typeof app.reason === 'string' || app.reason === null)
        )
          return;
        return { application: { status: app.status, reason: app.reason } };
      },
      { accessToken: token, signal: controller.signal },
    )
      .then((result) => setApplication(result.application))
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(false);
    try {
      const result = await requestJson(
        'hall-owner/applications',
        (value) => {
          if (
            !value ||
            typeof value !== 'object' ||
            !('status' in value) ||
            typeof value.status !== 'string'
          )
            return;
          return { status: value.status, reason: null };
        },
        {
          method: 'POST',
          accessToken: token,
          body: {
            hallName: form.get('hallName'),
            location: form.get('location'),
            contactPhone: form.get('phone'),
          },
        },
      );
      setApplication(result);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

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
        }
      >
        قدّم قاعتك للأشخاص الذين يبحثون عن مكان لمناسباتهم في اللاذقية.
      </AccountBanner>

      <section aria-labelledby="owner-benefits-title" className="scroll-reveal">
        <h2
          id="owner-benefits-title"
          className="text-emerald-dark mb-4 text-3xl font-bold sm:text-4xl"
        >
          مزايا الانضمام
        </h2>
        <ul className="border-gold/40 bg-surface grid overflow-hidden rounded-card border sm:grid-cols-3">
          {benefits.map(({ title, description, Icon }, index) => (
            <li
              key={title}
              className={
                index > 0
                  ? 'border-gold/25 border-t p-card sm:border-s sm:border-t-0'
                  : 'p-card'
              }
            >
              <Icon aria-hidden="true" className="text-gold-dark mb-4 size-6" />
              <h3 className="text-emerald-dark text-2xl font-bold">{title}</h3>
              <p className="text-muted mt-2 leading-7">{description}</p>
            </li>
          ))}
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
              className="text-emerald-dark text-3xl font-bold"
            >
              طلب انضمام قاعة
            </h2>
            <p
              id="owner-application-availability"
              className="bg-ivory text-muted border-gold/30 mt-4 rounded-control border px-4 py-3 text-sm leading-6"
            >
              {error
                ? 'تعذّر معالجة الطلب. يرجى المحاولة مرة أخرى.'
                : 'أدخل بيانات القاعة لإرسال طلب الانضمام.'}
            </p>
            {loading && (
              <p role="status" className="text-muted mt-4">
                جارٍ التحقق من جلسة الدخول…
              </p>
            )}
            {!account && !loading && (
              <div className="mt-4 space-y-2">
                <p className="text-muted">يلزم تسجيل الدخول لتقديم الطلب.</p>
                <Link
                  to="/login"
                  state={{
                    from: {
                      pathname: '/apply',
                      search: '',
                      hash: '#owner-application-form',
                    },
                  }}
                  className="text-emerald inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
                >
                  سجّل الدخول{' '}
                  <ArrowLeft aria-hidden="true" className="size-4" />
                </Link>
              </div>
            )}
            <form
              key={account?.id ?? 'guest'}
              onSubmit={submit}
              aria-describedby="owner-application-availability"
              className="mt-5 space-y-5"
            >
              <fieldset
                disabled={!account || busy || Boolean(application)}
                className="grid min-w-0 gap-5 sm:grid-cols-2"
              >
                <legend className="sr-only">بيانات طلب الانضمام</legend>
                <Input
                  name="contactName"
                  label="اسم جهة التواصل"
                  autoComplete="name"
                  defaultValue={account?.name}
                  required
                />
                <Input
                  name="phone"
                  label="رقم الهاتف"
                  type="tel"
                  autoComplete="tel"
                  dir="ltr"
                  defaultValue={account?.phone}
                  required
                />
                <div className="sm:col-span-2">
                  <Input
                    name="email"
                    label="البريد الإلكتروني"
                    type="email"
                    autoComplete="email"
                    dir="ltr"
                    defaultValue={account?.email}
                    required
                  />
                </div>
                <Input name="hallName" label="اسم القاعة" required />
                <Input name="location" label="موقع القاعة" required />
              </fieldset>
              <Button
                type="submit"
                variant="gold"
                size="lg"
                disabled={!account || busy || Boolean(application)}
                className="w-full sm:w-auto"
              >
                إرسال طلب الانضمام
              </Button>
            </form>
          </Card>
        </section>
        <ApplicationStatus
          application={
            application
              ? {
                  label:
                    application.status === 'APPROVED'
                      ? 'مقبول'
                      : application.status === 'REJECTED'
                        ? 'مرفوض'
                        : 'قيد المراجعة',
                  rejectionReason: application.reason ?? undefined,
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}

import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getHalls, type Hall } from '@/api/halls';
import { HallCard } from '@/features/halls/HallCard';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';

export function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <Card className="route-notice border-gold/35 mx-auto max-w-2xl">
      <span aria-hidden="true" className="bg-gold mb-4 block h-px w-12" />
      <h1 className="text-emerald-dark text-4xl leading-tight font-bold text-balance sm:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="text-muted mt-3 leading-8">{description}</p>
      )}
    </Card>
  );
}

export function HallsPage() {
  const [halls, setHalls] = useState<Hall[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getHalls(controller.signal)
      .then(setHalls)
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <section className="space-y-6">
      <h1 className="text-emerald-dark text-4xl font-bold">قاعات الأفراح</h1>
      {error ? (
        <ErrorState
          title="تعذّر تحميل القاعات"
          action={
            <button
              onClick={() => {
                setError(false);
                setAttempt(attempt + 1);
              }}
            >
              إعادة المحاولة
            </button>
          }
        />
      ) : halls === null ? (
        <p>جارٍ تحميل القاعات…</p>
      ) : halls.length === 0 ? (
        <p>لا توجد قاعات متاحة حالياً.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {halls.map((hall) => (
            <HallCard
              key={hall.id}
              name={hall.name}
              location={hall.location}
              capacity={hall.capacity}
              basePriceLabel={new Intl.NumberFormat('ar-SY', {
                style: 'currency',
                currency: 'SYP',
              }).format(hall.basePrice)}
              photoUrl={hall.photoUrls[0] ?? ''}
              detailsTo={`/halls/${encodeURIComponent(hall.id)}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function StatusPage({
  code,
  title,
  description,
}: {
  code: string;
  title: string;
  description: string;
}) {
  return (
    <Card className="route-notice border-gold/35 mx-auto max-w-xl">
      <p className="text-gold-dark font-bold">{code}</p>
      <h1 className="text-emerald-dark mt-2 text-4xl font-bold">{title}</h1>
      <p className="text-muted mt-3 leading-8">{description}</p>
      <HomeLink />
    </Card>
  );
}

function HomeLink() {
  return (
    <Link
      to="/"
      className="text-emerald border-gold/45 hover:bg-ivory mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-bold transition-colors"
    >
      العودة إلى الرئيسية
      <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  );
}

export function ForbiddenPage({
  description = 'ليس لديك صلاحية الوصول إلى هذه الصفحة.',
}: {
  description?: string;
}) {
  return (
    <StatusPage code="٤٠٣" title="الوصول غير متاح" description={description} />
  );
}

export function NotFoundPage() {
  return (
    <StatusPage
      code="٤٠٤"
      title="الصفحة غير موجودة"
      description="تعذّر العثور على الصفحة المطلوبة."
    />
  );
}

export function RouteErrorPage() {
  return (
    <ErrorState
      title="تعذّر عرض الصفحة"
      description="حاول العودة إلى الرئيسية وفتح الصفحة مرة أخرى."
      action={<HomeLink />}
    />
  );
}

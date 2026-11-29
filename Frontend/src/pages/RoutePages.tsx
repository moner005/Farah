import { Link } from 'react-router';
import { ArrowLeft, CalendarDays } from 'lucide-react';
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
  return (
    <Card className="route-notice border-gold/35 mx-auto max-w-3xl">
      <span className="border-gold/45 bg-ivory text-gold-dark mb-5 grid size-12 place-items-center rounded-full">
        <CalendarDays aria-hidden="true" className="size-5" />
      </span>
      <h1 className="text-emerald-dark text-4xl leading-tight font-bold sm:text-5xl">
        قاعات الأفراح
      </h1>
      <p className="text-muted mt-3 leading-7">عرض القاعات غير متاح حالياً.</p>
      <HomeLink />
    </Card>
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

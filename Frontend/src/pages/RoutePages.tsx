import { Link } from 'react-router';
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
    <Card className="mx-auto max-w-xl">
      <h1 className="text-emerald-dark text-4xl font-bold">{title}</h1>
      {description && (
        <p className="text-muted mt-3 leading-8">{description}</p>
      )}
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
    <Card className="mx-auto max-w-xl">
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
      className="text-emerald mt-4 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
    >
      العودة إلى الرئيسية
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

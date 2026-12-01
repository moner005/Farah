import { Link } from 'react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { useLocale } from '@/i18n/useLocale';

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
      <h1 className="text-heading text-4xl leading-tight font-bold text-balance sm:text-5xl">
        {title}
      </h1>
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
    <Card className="route-notice border-gold/35 mx-auto max-w-xl">
      <p className="text-gold-dark font-bold">{code}</p>
      <h1 className="text-heading mt-2 text-4xl font-bold">{title}</h1>
      <p className="text-muted mt-3 leading-8">{description}</p>
      <HomeLink />
    </Card>
  );
}

function HomeLink() {
  const { locale, copy } = useLocale();
  return (
    <Link
      to="/"
      className="text-action border-gold/45 hover:bg-canvas mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border px-4 font-bold transition-colors"
    >
      {copy.routes.home}
      {locale === 'ar' ? (
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
      ) : (
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      )}
    </Link>
  );
}

export function ForbiddenPage({ description }: { description?: string }) {
  const { locale, copy } = useLocale();
  const text = copy.routes;
  return (
    <StatusPage
      code={locale === 'ar' ? '٤٠٣' : '403'}
      title={text.forbiddenTitle}
      description={description ?? text.forbidden}
    />
  );
}

export function NotFoundPage() {
  const { locale, copy } = useLocale();
  const text = copy.routes;
  return (
    <StatusPage
      code={locale === 'ar' ? '٤٠٤' : '404'}
      title={text.notFoundTitle}
      description={text.notFound}
    />
  );
}

export function RouteErrorPage() {
  const { copy } = useLocale();
  const text = copy.routes;
  return (
    <ErrorState
      title={text.error}
      description={text.errorDescription}
      action={<HomeLink />}
    />
  );
}

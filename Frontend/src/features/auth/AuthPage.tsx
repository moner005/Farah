import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { ApiError } from '@/api/client';
import { Button, Input, LoadingSpinner } from '@/components/ui';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useLocale } from '@/i18n/useLocale';
import { authDestination } from './authDestination';
import { PasswordField } from './PasswordField';
import { useAuth } from './session';
import './auth.css';

type Mode = 'login' | 'register';
type Field = 'name' | 'email' | 'phone' | 'password' | 'confirmation';
type Errors = Partial<Record<Field, Field>>;
type SubmissionFeedback =
  | 'conflict'
  | 'unauthorized'
  | 'validation'
  | 'network'
  | 'registerSession'
  | 'loginSession'
  | 'unavailable';

function submissionError(error: unknown, mode: Mode) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'conflict';
    if (error.kind === 'unauthorized') return 'unauthorized';
    if (error.kind === 'validation') return 'validation';
    if (error.kind === 'network' || error.kind === 'configuration')
      return 'network';
  }
  if (error instanceof Error && error.message === 'session-verification') {
    return mode === 'register' ? 'registerSession' : 'loginSession';
  }
  return 'unavailable';
}

export function AuthPage({ mode }: { mode: Mode }) {
  const { locale, copy } = useLocale();
  const text = copy.auth;
  const auth = useAuth();
  const location = useLocation();
  const registration = mode === 'register';
  const title = text.title[mode];
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<SubmissionFeedback | null>(null);
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const field = (name: Field) => String(values.get(name) ?? '');
    const email = field('email').trim().toLowerCase();
    const name = field('name').trim();
    const phone = field('phone').trim();
    const password = field('password');
    const issues: Errors = {};

    if (registration && (!name || [...name].length > 100)) issues.name = 'name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254)
      issues.email = 'email';
    if (registration && ([...phone].length < 5 || [...phone].length > 30))
      issues.phone = 'phone';
    if ([...password].length < 12 || [...password].length > 128)
      issues.password = 'password';
    if (
      registration &&
      (!field('confirmation') || field('confirmation') !== password)
    )
      issues.confirmation = 'confirmation';

    setMessage(null);
    setErrors(issues);
    const first = Object.keys(issues)[0];
    if (first) {
      const input = form.elements.namedItem(first);
      if (input instanceof HTMLElement) input.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      if (registration)
        await auth.register(
          { name, email, phone, password },
          controller.signal,
        );
      else await auth.login({ email, password }, controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) setMessage(submissionError(error, mode));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  if (auth.session.status === 'authenticated') {
    return (
      <Navigate
        replace
        to={authDestination(auth.session.user.role, location.state)}
      />
    );
  }

  return (
    <section
      aria-labelledby="auth-title"
      className="auth-layout border-gold/35 bg-surface shadow-lift mx-auto grid max-w-6xl overflow-hidden rounded-dialog border lg:grid-cols-[0.88fr_1.12fr]"
    >
      <header className="auth-aside bg-midnight text-ivory relative isolate overflow-hidden px-card py-9 sm:px-10 sm:py-12 lg:flex lg:flex-col lg:justify-center lg:py-20">
        <div className="auth-wordmark mb-6">
          <BrandLogo placement="auth" />
        </div>
        <h1
          id="auth-title"
          className="text-4xl leading-tight font-bold text-balance sm:text-5xl"
        >
          {title}
        </h1>
        <p className="text-ivory/90 mt-4 max-w-xs leading-7">
          {registration ? text.intro.register : text.intro.login}
        </p>
      </header>
      <div className="auth-form-panel px-card py-8 sm:px-10 sm:py-12 lg:px-14">
        {auth.session.status === 'loading' ? (
          <div className="flex min-h-44 items-center justify-center">
            <LoadingSpinner label={text.checking} className="text-action" />
          </div>
        ) : (
          <>
            {auth.session.status === 'error' && (
              <p role="status" className="text-muted mb-4 text-sm">
                {text.sessionError}
              </p>
            )}
            <form noValidate onSubmit={submit} className="space-y-5">
              <fieldset disabled={pending} className="min-w-0 space-y-5">
                {registration && (
                  <Input
                    name="name"
                    label={text.fields.name}
                    autoComplete="name"
                    error={
                      errors.name ? text.validation[errors.name] : undefined
                    }
                    required
                  />
                )}
                <Input
                  name="email"
                  label={text.fields.email}
                  type="email"
                  dir="ltr"
                  autoComplete={registration ? 'email' : 'username'}
                  error={
                    errors.email ? text.validation[errors.email] : undefined
                  }
                  required
                />
                {registration && (
                  <Input
                    name="phone"
                    label={text.fields.phone}
                    type="tel"
                    dir="ltr"
                    autoComplete="tel"
                    error={
                      errors.phone ? text.validation[errors.phone] : undefined
                    }
                    required
                  />
                )}
                <PasswordField
                  name="password"
                  label={text.fields.password}
                  autoComplete={
                    registration ? 'new-password' : 'current-password'
                  }
                  error={
                    errors.password
                      ? text.validation[errors.password]
                      : undefined
                  }
                  strength={registration}
                />
                {registration && (
                  <PasswordField
                    name="confirmation"
                    label={text.fields.confirmation}
                    autoComplete="new-password"
                    error={
                      errors.confirmation
                        ? text.validation[errors.confirmation]
                        : undefined
                    }
                  />
                )}
              </fieldset>
              {message && (
                <p
                  role="alert"
                  className="bg-danger-soft text-danger rounded-control border border-danger/20 p-3 text-sm leading-6"
                >
                  {text.feedback[message]}
                </p>
              )}
              <Button type="submit" size="lg" fullWidth loading={pending}>
                {pending ? text.pending : title}
              </Button>
            </form>
            <p className="border-border text-muted mt-7 flex flex-wrap items-center gap-x-2 border-t pt-4 text-sm">
              {registration ? text.haveAccount : text.noAccount}
              <Link
                to={registration ? '/login' : '/register'}
                state={location.state}
                className="text-action inline-flex min-h-11 items-center gap-1.5 font-bold underline-offset-4 hover:underline"
              >
                {registration ? text.signIn : text.createAccount}
                {locale === 'ar' ? (
                  <ArrowLeft aria-hidden="true" className="size-4" />
                ) : (
                  <ArrowRight aria-hidden="true" className="size-4" />
                )}
              </Link>
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function LoginPage() {
  return <AuthPage key="login" mode="login" />;
}

export function RegisterPage() {
  return <AuthPage key="register" mode="register" />;
}

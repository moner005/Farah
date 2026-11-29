import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { ApiError } from '@/api/client';
import { Button, Input, LoadingSpinner } from '@/components/ui';
import { authDestination } from './authDestination';
import { PasswordField } from './PasswordField';
import { useAuth } from './session';
import './auth.css';

type Mode = 'login' | 'register';
type Field = 'name' | 'email' | 'phone' | 'password' | 'confirmation';
type Errors = Partial<Record<Field, string>>;

function submissionError(error: unknown, mode: Mode) {
  if (error instanceof ApiError) {
    if (error.status === 409)
      return 'يوجد حساب بهذا البريد الإلكتروني. جرّب تسجيل الدخول.';
    if (error.kind === 'unauthorized')
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو الحساب غير نشط.';
    if (error.kind === 'validation')
      return 'يرجى مراجعة البيانات المدخلة والمحاولة مجدداً.';
    if (error.kind === 'network' || error.kind === 'configuration')
      return 'تعذّر الاتصال بالخدمة. حاول مجدداً لاحقاً.';
  }
  if (error instanceof Error && error.message === 'session-verification') {
    return mode === 'register'
      ? 'أُنشئ الحساب، لكن تعذّر التحقق من الجلسة. حاول تسجيل الدخول.'
      : 'تعذّر التحقق من الجلسة. حاول تسجيل الدخول مجدداً.';
  }
  return 'الخدمة غير متاحة حالياً. حاول مجدداً لاحقاً.';
}

export function AuthPage({ mode }: { mode: Mode }) {
  const auth = useAuth();
  const location = useLocation();
  const registration = mode === 'register';
  const title = registration ? 'إنشاء حساب' : 'تسجيل الدخول';
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState('');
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

    if (registration && (!name || [...name].length > 100))
      issues.name = 'أدخل الاسم الكامل، بحد أقصى ١٠٠ محرف.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254)
      issues.email = 'أدخل بريداً إلكترونياً صالحاً، بحد أقصى ٢٥٤ محرفاً.';
    if (registration && ([...phone].length < 5 || [...phone].length > 30))
      issues.phone = 'أدخل رقم هاتف من ٥ إلى ٣٠ محرفاً.';
    if ([...password].length < 12 || [...password].length > 128)
      issues.password = 'أدخل كلمة مرور من ١٢ إلى ١٢٨ محرفاً.';
    if (
      registration &&
      (!field('confirmation') || field('confirmation') !== password)
    )
      issues.confirmation = 'أعد كتابة كلمة المرور نفسها للتأكيد.';

    setMessage('');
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
      <header className="auth-aside bg-emerald-dark text-ivory relative isolate overflow-hidden px-card py-9 sm:px-10 sm:py-12 lg:flex lg:flex-col lg:justify-center lg:py-20">
        <div
          className="auth-wordmark font-heading text-gold-light mb-6 text-5xl leading-none font-bold"
          aria-hidden="true"
        >
          فرح
        </div>
        <h1
          id="auth-title"
          className="text-4xl leading-tight font-bold text-balance sm:text-5xl"
        >
          {title}
        </h1>
        <p className="text-ivory/90 mt-4 max-w-xs leading-7">
          {registration
            ? 'أنشئ حسابك لتتمكّن من حجز القاعات ومتابعة حجوزاتك.'
            : 'ادخل إلى حسابك لمتابعة حجزك أو الاطّلاع على حجوزاتك.'}
        </p>
      </header>
      <div className="auth-form-panel px-card py-8 sm:px-10 sm:py-12 lg:px-14">
        {auth.session.status === 'loading' ? (
          <div className="flex min-h-44 items-center justify-center">
            <LoadingSpinner
              label="جارٍ التحقق من الجلسة"
              className="text-emerald"
            />
          </div>
        ) : (
          <>
            {auth.session.status === 'error' && (
              <p role="status" className="text-muted mb-4 text-sm">
                تعذّر استعادة جلستك السابقة. سجّل الدخول للمتابعة.
              </p>
            )}
            <form noValidate onSubmit={submit} className="space-y-5">
              <fieldset disabled={pending} className="min-w-0 space-y-5">
                {registration && (
                  <Input
                    name="name"
                    label="الاسم الكامل"
                    autoComplete="name"
                    error={errors.name}
                    required
                  />
                )}
                <Input
                  name="email"
                  label="البريد الإلكتروني"
                  type="email"
                  dir="ltr"
                  autoComplete={registration ? 'email' : 'username'}
                  error={errors.email}
                  required
                />
                {registration && (
                  <Input
                    name="phone"
                    label="رقم الهاتف"
                    type="tel"
                    dir="ltr"
                    autoComplete="tel"
                    error={errors.phone}
                    required
                  />
                )}
                <PasswordField
                  name="password"
                  label="كلمة المرور"
                  autoComplete={
                    registration ? 'new-password' : 'current-password'
                  }
                  error={errors.password}
                  strength={registration}
                />
                {registration && (
                  <PasswordField
                    name="confirmation"
                    label="تأكيد كلمة المرور"
                    autoComplete="new-password"
                    error={errors.confirmation}
                  />
                )}
              </fieldset>
              {message && (
                <p
                  role="alert"
                  className="bg-danger-soft text-danger rounded-control border border-danger/20 p-3 text-sm leading-6"
                >
                  {message}
                </p>
              )}
              <Button type="submit" size="lg" fullWidth loading={pending}>
                {pending ? 'جارٍ المتابعة…' : title}
              </Button>
            </form>
            <p className="border-border text-muted mt-7 flex flex-wrap items-center gap-x-2 border-t pt-4 text-sm">
              {registration ? 'لديك حساب؟' : 'ليس لديك حساب؟'}
              <Link
                to={registration ? '/login' : '/register'}
                state={location.state}
                className="text-emerald inline-flex min-h-11 items-center gap-1.5 font-bold underline-offset-4 hover:underline"
              >
                {registration ? 'سجّل الدخول' : 'أنشئ حساباً'}
                <ArrowLeft aria-hidden="true" className="size-4" />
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

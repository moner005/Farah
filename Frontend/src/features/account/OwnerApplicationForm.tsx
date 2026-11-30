import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Account } from '@/api/authContract';
import {
  hallOwnerApplicationsApi,
  type HallOwnerApplicationInput,
} from '@/api/hallOwnerApplications';
import { ApiError } from '@/api/transport';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import type { OwnerApplicationState } from './useOwnerApplication';

type Field = keyof HallOwnerApplicationInput;
type Errors = Partial<Record<Field, string>>;
type Feedback =
  'submitted' | 'conflict' | 'validation' | 'forbidden' | 'uncertain';

const messages: Record<Feedback, string> = {
  submitted: 'تم إرسال طلب الانضمام.',
  conflict: 'يوجد طلب انضمام لهذا الحساب. يمكنك متابعة حالته هنا.',
  validation: 'راجع بيانات القاعة ورقم الهاتف ثم حاول مجدداً.',
  forbidden: 'هذا الحساب غير مخوّل بتقديم طلب انضمام.',
  uncertain:
    'تعذّر التحقق من إرسال الطلب. راجع حالة الطلب قبل المحاولة مجدداً.',
};

function validate({
  hallName,
  location,
  contactPhone,
}: HallOwnerApplicationInput): Errors {
  const errors: Errors = {};
  if (!hallName || [...hallName].length > 100)
    errors.hallName = 'أدخل اسم قاعة من محرف واحد إلى ١٠٠ محرف.';
  if (!location || [...location].length > 200)
    errors.location = 'أدخل موقع القاعة من محرف واحد إلى ٢٠٠ محرف.';
  if ([...contactPhone].length < 5 || [...contactPhone].length > 30)
    errors.contactPhone = 'أدخل رقم هاتف من ٥ إلى ٣٠ محرفاً.';
  return errors;
}

export function OwnerApplicationForm({
  account,
  accessToken,
  state,
  refresh,
}: {
  account: Account;
  accessToken: string;
  state: OwnerApplicationState;
  refresh: () => void;
}) {
  const { logout } = useAuth();
  const [errors, setErrors] = useState<Errors>({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const request = useRef<AbortController>(null);
  useEffect(() => () => request.current?.abort(), []);

  const existing = state.status === 'ready' && state.data !== null;
  const locked =
    feedback === 'submitted' ||
    feedback === 'conflict' ||
    feedback === 'forbidden';
  const maySubmit = !locked && state.status === 'ready' && !existing;
  const visibleFeedback =
    existing && feedback === 'uncertain' ? null : feedback;
  const isNotice =
    visibleFeedback === 'submitted' || visibleFeedback === 'conflict';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !maySubmit) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      hallName: String(data.get('hallName') ?? '').trim(),
      location: String(data.get('location') ?? '').trim(),
      contactPhone: String(data.get('contactPhone') ?? '').trim(),
    };
    const problems = validate(input);
    const firstField = Object.keys(problems)[0];
    setErrors(problems);
    setFeedback(null);
    if (firstField) {
      const field = form.elements.namedItem(firstField);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setSubmitting(true);
    try {
      await hallOwnerApplicationsApi.submit(
        input,
        account.id,
        accessToken,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setFeedback('submitted');
      refresh();
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.kind === 'unauthorized') {
        logout();
        return;
      }
      if (error instanceof ApiError && error.kind === 'validation') {
        setFeedback('validation');
        return;
      }
      setFeedback(
        error instanceof ApiError && error.status === 409
          ? 'conflict'
          : error instanceof ApiError && error.kind === 'forbidden'
            ? 'forbidden'
            : 'uncertain',
      );
      refresh();
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSubmitting(false);
    }
  }

  function clearError(field: Field) {
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  return (
    <div className="mt-5 space-y-4">
      {visibleFeedback && (
        <p
          role={isNotice ? 'status' : 'alert'}
          className={isNotice ? 'text-success' : 'text-danger'}
        >
          {messages[visibleFeedback]}
        </p>
      )}
      {existing && !visibleFeedback && (
        <p className="text-muted">
          سبق أن قدّمت طلب انضمام. يمكنك متابعة حالته هنا.
        </p>
      )}
      <form
        noValidate
        onSubmit={submit}
        hidden={!maySubmit}
        className="space-y-5"
      >
        <fieldset
          disabled={!maySubmit || submitting}
          className="grid min-w-0 gap-5 sm:grid-cols-2"
        >
          <legend className="sr-only">بيانات طلب الانضمام</legend>
          <Input
            label="اسم جهة التواصل"
            value={account.name}
            readOnly
            className="bg-ivory"
          />
          <Input
            name="contactPhone"
            label="رقم الهاتف"
            type="tel"
            autoComplete="tel"
            dir="ltr"
            defaultValue={account.phone}
            required
            error={errors.contactPhone}
            onChange={() => clearError('contactPhone')}
          />
          <div className="sm:col-span-2">
            <Input
              label="البريد الإلكتروني"
              type="email"
              dir="ltr"
              value={account.email}
              readOnly
              className="bg-ivory"
            />
          </div>
          <Input
            name="hallName"
            label="اسم القاعة"
            required
            error={errors.hallName}
            onChange={() => clearError('hallName')}
          />
          <Input
            name="location"
            label="موقع القاعة"
            required
            error={errors.location}
            onChange={() => clearError('location')}
          />
        </fieldset>
        <Button
          type="submit"
          variant="gold"
          size="lg"
          disabled={!maySubmit}
          loading={submitting}
          className="w-full sm:w-auto"
        >
          إرسال طلب الانضمام
        </Button>
      </form>
    </div>
  );
}

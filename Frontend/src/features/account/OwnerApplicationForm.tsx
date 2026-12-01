import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Account } from '@/api/authContract';
import {
  hallOwnerApplicationsApi,
  type HallOwnerApplicationInput,
} from '@/api/hallOwnerApplications';
import { ApiError } from '@/api/transport';
import { Button, Input } from '@/components/ui';
import { useAuth } from '@/features/auth/session';
import { useLocale } from '@/i18n/useLocale';
import type { OwnerApplicationState } from './useOwnerApplication';

type Field = keyof HallOwnerApplicationInput;
type Errors = Partial<Record<Field, Field>>;
type Feedback =
  'submitted' | 'conflict' | 'validation' | 'forbidden' | 'uncertain';

function validate({
  hallName,
  location,
  contactPhone,
}: HallOwnerApplicationInput): Errors {
  const errors: Errors = {};
  if (!hallName || [...hallName].length > 100) errors.hallName = 'hallName';
  if (!location || [...location].length > 200) errors.location = 'location';
  if ([...contactPhone].length < 5 || [...contactPhone].length > 30)
    errors.contactPhone = 'contactPhone';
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
  const { copy } = useLocale();
  const text = copy.application;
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
          {text.feedback[visibleFeedback]}
        </p>
      )}
      {existing && !visibleFeedback && (
        <p className="text-muted">{text.alreadyApplied}</p>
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
          <legend className="sr-only">{text.legend}</legend>
          <Input
            label={text.fields.contact}
            value={account.name}
            readOnly
            dir="auto"
            className="bg-canvas"
          />
          <Input
            name="contactPhone"
            label={text.fields.phone}
            type="tel"
            autoComplete="tel"
            dir="ltr"
            defaultValue={account.phone}
            required
            error={
              errors.contactPhone
                ? text.validation[errors.contactPhone]
                : undefined
            }
            onChange={() => clearError('contactPhone')}
          />
          <div className="sm:col-span-2">
            <Input
              label={text.fields.email}
              type="email"
              dir="ltr"
              value={account.email}
              readOnly
              className="bg-canvas"
            />
          </div>
          <Input
            name="hallName"
            label={text.fields.hall}
            required
            dir="auto"
            error={
              errors.hallName ? text.validation[errors.hallName] : undefined
            }
            onChange={() => clearError('hallName')}
          />
          <Input
            name="location"
            label={text.fields.location}
            required
            dir="auto"
            error={
              errors.location ? text.validation[errors.location] : undefined
            }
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
          {text.submit}
        </Button>
      </form>
    </div>
  );
}

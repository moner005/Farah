import { UserRound } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { ApiError } from '@/api/client';
import type { Account, ProfileUpdate, Role } from '@/api/authContract';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSpinner,
  Skeleton,
} from '@/components/ui';
import { AccountBanner } from './AccountSections';
import './account.css';

export type ProfileState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; user: Account };

type Save = (patch: ProfileUpdate, signal: AbortSignal) => Promise<Account>;

const roles = {
  CUSTOMER: 'عميل',
  HALL_OWNER: 'صاحب قاعة',
  SITE_OWNER: 'مالك الموقع',
} as const;

function ProfileForm({
  user,
  save,
  role,
}: {
  user: Account;
  save: Save;
  role?: Role;
}) {
  const [saved, setSaved] = useState(user);
  const [draft, setDraft] = useState({ name: user.name, phone: user.phone });
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const request = useRef<AbortController>(null);
  useEffect(() => () => request.current?.abort(), []);

  const name = draft.name.trim();
  const phone = draft.phone.trim();
  const nameChanged = name !== saved.name;
  const phoneChanged = phone !== saved.phone;
  const hasChanges = nameChanged || phoneChanged;

  function edit(field: 'name' | 'phone', value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || !hasChanges) return;

    const problems: typeof errors = {};
    if (nameChanged && (!name || [...name].length > 100))
      problems.name = 'أدخل اسماً من محرف واحد إلى ١٠٠ محرف.';
    if (phoneChanged && ([...phone].length < 5 || [...phone].length > 30))
      problems.phone = 'أدخل رقم هاتف من ٥ إلى ٣٠ محرفاً.';
    setErrors(problems);
    setFeedback(null);
    if (problems.name || problems.phone) {
      const first = event.currentTarget.elements.namedItem(
        problems.name ? 'name' : 'phone',
      );
      if (first instanceof HTMLElement) first.focus();
      return;
    }

    const patch: ProfileUpdate = nameChanged
      ? { name, ...(phoneChanged ? { phone } : {}) }
      : { phone };
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    try {
      const updated = await save(patch, controller.signal);
      if (controller.signal.aborted) return;
      setSaved(updated);
      setDraft({ name: updated.name, phone: updated.phone });
      setFeedback({ kind: 'success', text: 'تم حفظ التغييرات.' });
    } catch (error) {
      if (controller.signal.aborted) return;
      setFeedback({
        kind: 'error',
        text:
          error instanceof ApiError && error.kind === 'validation'
            ? 'راجع الاسم ورقم الهاتف ثم حاول الحفظ مجدداً.'
            : 'تعذّر حفظ التغييرات. يمكنك المحاولة مجدداً.',
      });
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return (
    <Card variant="elevated" className="scroll-reveal">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <UserRound
            aria-hidden="true"
            className="text-gold-dark size-6 shrink-0"
          />
          <h2 className="text-heading text-3xl font-bold">بيانات الحساب</h2>
        </div>
        <Badge variant="gold">{roles[role ?? saved.role]}</Badge>
      </div>
      <form noValidate onSubmit={submit} className="space-y-5">
        <fieldset
          disabled={saving}
          className="grid min-w-0 gap-5 sm:grid-cols-2"
        >
          <Input
            name="name"
            label="الاسم الكامل"
            autoComplete="name"
            required
            value={draft.name}
            error={errors.name}
            onChange={(event) => edit('name', event.currentTarget.value)}
          />
          <Input
            name="phone"
            label="رقم الهاتف"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            required
            value={draft.phone}
            error={errors.phone}
            onChange={(event) => edit('phone', event.currentTarget.value)}
          />
          <div className="sm:col-span-2">
            <Input
              label="البريد الإلكتروني"
              type="email"
              dir="ltr"
              value={saved.email}
              readOnly
              hint="البريد الإلكتروني للقراءة فقط."
              className="bg-canvas"
            />
          </div>
        </fieldset>
        {feedback && (
          <p
            role={feedback.kind === 'error' ? 'alert' : 'status'}
            className={
              feedback.kind === 'error' ? 'text-danger' : 'text-success'
            }
          >
            {feedback.text}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!hasChanges}
          loading={saving}
          className="w-full sm:w-auto"
        >
          حفظ التغييرات
        </Button>
      </form>
    </Card>
  );
}

export function ProfileView({
  state,
  save,
  role,
  application,
}: {
  state: ProfileState;
  save: Save;
  role?: Role;
  application?: ReactNode;
}) {
  return (
    <div className="space-y-7 sm:space-y-9">
      <AccountBanner title="الملف الشخصي">
        راجع بيانات حسابك وحدّث اسمك ورقم هاتفك.
      </AccountBanner>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.52fr)]">
        {state.status === 'loading' && (
          <Card variant="outlined">
            <LoadingSpinner
              label="جارٍ تحميل بيانات الحساب"
              className="text-action mb-4"
            />
            <Skeleton className="h-28" />
          </Card>
        )}
        {state.status === 'error' && (
          <ErrorState
            title="تعذّر تحميل بيانات الحساب"
            action={
              <Button variant="outline" onClick={state.retry}>
                إعادة المحاولة
              </Button>
            }
          />
        )}
        {state.status === 'ready' && (
          <ProfileForm
            key={state.user.id}
            user={state.user}
            save={save}
            role={role}
          />
        )}
        {application}
      </div>
    </div>
  );
}

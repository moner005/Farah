import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { FieldFrame } from '@/components/ui/FieldFrame';
import { controlClasses, fieldDescription } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';
import { useLocale } from '@/i18n/useLocale';

function passwordStrength(value: string) {
  const length = [...value].length;
  if (!length) return 0;
  if (length < 12) return 1;
  const varied = /\p{L}/u.test(value) && /[^\p{L}\s]/u.test(value);
  if (length >= 20 && varied) return 4;
  return length >= 16 || varied ? 3 : 2;
}

export function PasswordField({
  name,
  label,
  autoComplete,
  error,
  strength = false,
}: {
  name: string;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  error?: string;
  strength?: boolean;
}) {
  const { copy } = useLocale();
  const text = copy.auth;
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [score, setScore] = useState(0);
  const hint = strength ? text.passwordHint : undefined;
  const meterId = strength ? `${id}-strength` : undefined;

  return (
    <div>
      <FieldFrame id={id} label={label} required error={error} hint={hint}>
        <div className="relative">
          <input
            id={id}
            name={name}
            type={visible ? 'text' : 'password'}
            autoComplete={autoComplete}
            dir="ltr"
            required
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={fieldDescription(id, hint, error, meterId)}
            onInput={
              strength
                ? (event) =>
                    setScore(passwordStrength(event.currentTarget.value))
                : undefined
            }
            className={cn(controlClasses, 'pr-14! text-left')}
          />
          <button
            type="button"
            aria-controls={id}
            aria-label={`${visible ? text.hidePassword : text.showPassword} ${label}`}
            onClick={() => setVisible(!visible)}
            className="text-action hover:bg-canvas absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-control transition-colors"
          >
            {visible ? (
              <EyeOff aria-hidden="true" className="size-5" />
            ) : (
              <Eye aria-hidden="true" className="size-5" />
            )}
          </button>
        </div>
      </FieldFrame>
      {strength && (
        <div id={meterId} className="mt-2">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {text.strengthLabels.map((label, index) => (
              <span
                key={label}
                className={cn(
                  'bg-border h-1 rounded-full transition-colors',
                  index < score && (score < 3 ? 'bg-warning' : 'bg-success'),
                )}
              />
            ))}
          </div>
          <p className="text-muted mt-1 text-sm">
            {text.strength}: {text.strengthLabels[score - 1] ?? text.unset}
          </p>
        </div>
      )}
    </div>
  );
}

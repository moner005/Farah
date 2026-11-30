import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { FieldFrame } from '@/components/ui/FieldFrame';
import { controlClasses, fieldDescription } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

const strengthLabels = ['ضعيفة', 'متوسطة', 'جيدة', 'قوية'];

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
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [score, setScore] = useState(0);
  const hint = strength ? 'من ١٢ إلى ١٢٨ محرفاً.' : undefined;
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
            dir="auto"
            required
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={fieldDescription(id, hint, error, meterId)}
            onInput={
              strength
                ? (event) =>
                    setScore(passwordStrength(event.currentTarget.value))
                : undefined
            }
            className={cn(controlClasses, 'pl-14!')}
          />
          <button
            type="button"
            aria-controls={id}
            aria-label={visible ? `إخفاء ${label}` : `إظهار ${label}`}
            onClick={() => setVisible(!visible)}
            className="text-emerald hover:bg-ivory absolute inset-e-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-control transition-colors"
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
            {strengthLabels.map((label, index) => (
              <span
                key={label}
                className={cn(
                  'bg-border h-1 rounded-full transition-colors',
                  index < score && (score < 3 ? 'bg-gold-dark' : 'bg-emerald'),
                )}
              />
            ))}
          </div>
          <p className="text-muted mt-1 text-sm">
            قوة كلمة المرور: {strengthLabels[score - 1] ?? 'لم تُحدّد'}
          </p>
        </div>
      )}
    </div>
  );
}

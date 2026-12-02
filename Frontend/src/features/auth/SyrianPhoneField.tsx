import { useId } from 'react';
import { FieldFrame } from '@/components/ui/FieldFrame';
import { controlClasses, fieldDescription } from '@/components/ui/fieldStyles';
import { cn } from '@/utils/cn';

function localDigits(value: string) {
  const normalized = value.replace(/[٠-٩۰-۹]/g, (digit) =>
    String(digit.charCodeAt(0) % 16),
  );
  const digits = normalized.replace(/\D/g, '');
  if (/^\s*\+/.test(normalized) && digits.startsWith('963'))
    return digits.slice(3).replace(/^0?/, '0');
  if (digits.startsWith('00963')) return digits.slice(5).replace(/^0?/, '0');
  return digits;
}

export function SyrianPhoneField({
  label,
  hint,
  error,
}: {
  label: string;
  hint: string;
  error?: string;
}) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error} required>
      <div className="relative" dir="ltr">
        <span
          aria-hidden="true"
          className="text-muted border-control-border pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 border-r pr-2 tabular-nums"
        >
          +963
        </span>
        <input
          id={id}
          name="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="0912345678"
          required
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={fieldDescription(id, hint, error)}
          onInput={(event) => {
            const input = event.currentTarget;
            const value = localDigits(input.value);
            if (value !== input.value) input.value = value;
          }}
          className={cn(controlClasses, 'pl-17! text-left tabular-nums')}
        />
      </div>
    </FieldFrame>
  );
}

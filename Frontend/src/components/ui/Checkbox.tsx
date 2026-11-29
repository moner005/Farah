import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { fieldDescription } from './fieldStyles';

type CheckboxProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
> & {
  label: ReactNode;
  description?: string;
  error?: string;
};

export function Checkbox({
  label,
  description,
  error,
  id,
  className,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          {...props}
          id={fieldId}
          type="checkbox"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={fieldDescription(
            fieldId,
            description,
            error,
            props['aria-describedby'],
          )}
          className={cn(
            'border-border text-emerald accent-emerald mt-1 size-5 shrink-0 rounded border focus-visible:outline-offset-2 disabled:opacity-60',
            className,
          )}
        />
        <div>
          <label
            htmlFor={fieldId}
            className="text-ink cursor-pointer text-sm font-bold leading-6"
          >
            {label}
          </label>
          {description && (
            <p
              id={`${fieldId}-hint`}
              className="text-muted mt-0.5 text-sm leading-6"
            >
              {description}
            </p>
          )}
        </div>
      </div>
      {error && (
        <p
          id={`${fieldId}-error`}
          className="text-danger mt-2 text-sm font-medium"
        >
          {error}
        </p>
      )}
    </div>
  );
}

import { ChevronDown } from 'lucide-react';
import { useId, type ComponentPropsWithRef } from 'react';
import { cn } from '@/utils/cn';
import { FieldFrame } from './FieldFrame';
import { controlClasses, fieldDescription } from './fieldStyles';

type SelectProps = ComponentPropsWithRef<'select'> & {
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
};

export function Select({
  label,
  hint,
  error,
  placeholder,
  id,
  className,
  required,
  children,
  'aria-describedby': describedBy,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <FieldFrame
      id={fieldId}
      label={label}
      required={required}
      hint={hint}
      error={error}
    >
      <div className="relative">
        <select
          {...props}
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={fieldDescription(fieldId, hint, error, describedBy)}
          className={cn(controlClasses, 'appearance-none pe-11', className)}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="text-emerald pointer-events-none absolute inset-e-4 top-1/2 size-4 -translate-y-1/2"
        />
      </div>
    </FieldFrame>
  );
}

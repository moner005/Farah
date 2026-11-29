import { useId, type ComponentPropsWithRef } from 'react';
import { cn } from '@/utils/cn';
import { FieldFrame } from './FieldFrame';
import { controlClasses, fieldDescription } from './fieldStyles';

type InputProps = Omit<ComponentPropsWithRef<'input'>, 'children'> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Input({
  label,
  hint,
  error,
  id,
  className,
  required,
  'aria-describedby': describedBy,
  ...props
}: InputProps) {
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
      <input
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={fieldDescription(fieldId, hint, error, describedBy)}
        className={cn(controlClasses, className)}
      />
    </FieldFrame>
  );
}

import { useId, type ComponentPropsWithRef } from 'react';
import { cn } from '@/utils/cn';
import { FieldFrame } from './FieldFrame';
import { controlClasses, fieldDescription } from './fieldStyles';

type TextareaProps = ComponentPropsWithRef<'textarea'> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Textarea({
  label,
  hint,
  error,
  id,
  className,
  required,
  'aria-describedby': describedBy,
  ...props
}: TextareaProps) {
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
      <textarea
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={fieldDescription(fieldId, hint, error, describedBy)}
        className={cn(controlClasses, 'min-h-28 resize-y', className)}
      />
    </FieldFrame>
  );
}

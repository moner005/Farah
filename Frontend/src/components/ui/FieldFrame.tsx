import type { ReactNode } from 'react';

type FieldFrameProps = {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
};

export function FieldFrame({
  id,
  label,
  required,
  hint,
  error,
  children,
}: FieldFrameProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-ink block text-sm font-bold">
        {label}
        {required && (
          <span className="text-danger ms-1" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-muted text-sm leading-6">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          className="text-danger text-sm font-medium leading-6"
        >
          {error}
        </p>
      )}
    </div>
  );
}

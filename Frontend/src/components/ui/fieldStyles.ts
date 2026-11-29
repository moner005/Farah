export const controlClasses =
  'border-border bg-surface text-ink placeholder:text-muted/75 focus:border-emerald focus:ring-emerald/15 min-h-11 w-full rounded-control border px-4 py-2.5 leading-6 outline-none transition-[border-color,box-shadow] duration-[var(--motion-fast)] focus:ring-4 disabled:cursor-not-allowed disabled:bg-ivory disabled:opacity-70 aria-invalid:border-danger aria-invalid:focus:ring-danger/15';

export function fieldDescription(
  id: string,
  hint?: string,
  error?: string,
  extra?: string,
) {
  return (
    [extra, hint && `${id}-hint`, error && `${id}-error`]
      .filter(Boolean)
      .join(' ') || undefined
  );
}

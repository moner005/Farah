export const controlClasses =
  'border-control-border bg-surface text-ink placeholder:text-muted focus:border-action focus:ring-action/15 min-h-11 w-full min-w-0 rounded-control border px-4 py-2.5 leading-6 outline-none transition-[border-color,box-shadow,background-color] duration-(--motion-fast) focus:ring-4 [&[readonly]]:bg-canvas disabled:cursor-not-allowed disabled:border-border disabled:bg-canvas disabled:opacity-70 aria-invalid:border-danger aria-invalid:focus:ring-danger/15';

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

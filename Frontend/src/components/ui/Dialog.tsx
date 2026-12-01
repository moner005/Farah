import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  closeLabel?: string;
};

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  closeLabel = 'إغلاق',
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      className={cn(
        'bg-surface text-ink shadow-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-dialog border-0 p-0 backdrop:bg-midnight/65 backdrop:backdrop-blur-[3px]',
        className,
      )}
    >
      <div className="p-card">
        <div className="flex items-start justify-between gap-5">
          <div>
            <h2 id={titleId} className="text-midnight text-2xl font-bold">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="text-muted mt-2 leading-7">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={() => onOpenChange(false)}
            className="text-muted hover:bg-ivory hover:text-midnight inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="mt-6">{children}</div>
        {footer && (
          <div className="border-border mt-7 flex flex-wrap justify-end gap-3 border-t pt-5">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

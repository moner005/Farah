import { Camera, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { Button, Dialog } from '@/components/ui';
import { useLocale } from '@/i18n/useLocale';
import { formatNumber } from '@/i18n/messages';
import type { HallDetails } from './hallDetails';

export function HallGallery({ photos }: { photos: HallDetails['photos'] }) {
  const { locale, copy } = useLocale();
  const text = copy.gallery;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const activeIndex = index < photos.length ? index : 0;
  const active = photos[activeIndex];

  if (!active) {
    return (
      <div className="border-gold/45 bg-midnight text-ivory grid min-h-44 place-content-center justify-items-center gap-3 rounded-card border px-4 text-center">
        <Camera aria-hidden="true" className="text-gold-champagne size-7" />
        <p>{text.none}</p>
      </div>
    );
  }

  function move(offset: number) {
    setIndex((activeIndex + offset + photos.length) % photos.length);
  }

  return (
    <section aria-label={text.label} className="space-y-3">
      <button
        type="button"
        aria-label={text.fullscreen}
        onClick={() => setOpen(true)}
        className="group bg-midnight relative block aspect-[16/10] w-full overflow-hidden rounded-card sm:aspect-[16/8]"
      >
        <img
          key={active.url}
          src={active.url}
          alt={active.alt}
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
        />
        <span className="bg-midnight text-ivory absolute inset-e-4 bottom-4 grid size-11 place-items-center rounded-full">
          <Maximize2 aria-hidden="true" className="size-5" />
        </span>
      </button>
      {photos.length > 1 && (
        <div
          className="flex gap-2 overflow-x-auto p-1"
          aria-label={text.choose}
        >
          {photos.map((photo, position) => (
            <button
              key={position}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`${text.view} ${formatNumber(position + 1, locale)}`}
              aria-pressed={activeIndex === position}
              className="border-border aria-pressed:border-gold-dark size-16 shrink-0 overflow-hidden rounded-control border-2"
            >
              <img
                src={photo.url}
                loading="lazy"
                alt=""
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={text.title}
        closeLabel={copy.common.close}
        className="h-dvh max-h-dvh! w-full! max-w-none! rounded-none!"
      >
        {open && (
          <div
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                move(
                  event.key === (locale === 'ar' ? 'ArrowLeft' : 'ArrowRight')
                    ? 1
                    : -1,
                );
              }
            }}
          >
            <img
              src={active.url}
              alt={active.alt}
              className="bg-midnight h-[calc(100dvh-12rem)] min-h-32 w-full rounded-card object-contain"
            />
            {photos.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Button variant="outline" onClick={() => move(-1)}>
                  {locale === 'ar' ? (
                    <ChevronRight aria-hidden="true" className="size-5" />
                  ) : null}
                  {text.previous}
                  {locale === 'en' ? (
                    <ChevronLeft aria-hidden="true" className="size-5" />
                  ) : null}
                </Button>
                <p role="status" className="text-muted">
                  {text.image} {formatNumber(activeIndex + 1, locale)} {text.of}{' '}
                  {formatNumber(photos.length, locale)}
                </p>
                <Button variant="outline" onClick={() => move(1)}>
                  {text.next}
                  {locale === 'ar' ? (
                    <ChevronLeft aria-hidden="true" className="size-5" />
                  ) : null}
                  {locale === 'en' ? (
                    <ChevronRight aria-hidden="true" className="size-5" />
                  ) : null}
                </Button>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </section>
  );
}

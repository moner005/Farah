import { ArrowLeft, ArrowRight, ImageOff, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router';
import { useLocale } from '@/i18n/useLocale';
import { formatCurrency, formatNumber } from '@/i18n/messages';
import './hallCard.css';

export type HallCardProps = {
  name: string;
  location: string;
  capacity: number;
  basePriceSyp: number;
  photoUrl?: string;
  detailsTo: string;
};

export function HallCard({
  name,
  location,
  capacity,
  basePriceSyp,
  photoUrl,
  detailsTo,
}: HallCardProps) {
  const { locale, copy } = useLocale();
  return (
    <article className="cinematic-hall-card border-border bg-surface relative overflow-hidden rounded-card border">
      <div className="hall-card-photo bg-midnight text-gold-champagne grid aspect-[4/3] place-items-center overflow-hidden">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={name}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <ImageOff aria-hidden="true" className="size-8" />
        )}
      </div>
      <div className="p-card">
        <h3 className="text-heading text-3xl leading-snug font-bold wrap-anywhere">
          <bdi>{name}</bdi>
        </h3>
        <dl className="text-muted mt-3 space-y-2">
          <div className="flex items-start gap-2.5">
            <dt>
              <MapPin aria-hidden="true" className="text-gold-dark size-5" />
              <span className="sr-only">{copy.home.location}</span>
            </dt>
            <dd>
              <bdi>{location}</bdi>
            </dd>
          </div>
          <div className="flex items-start gap-2.5">
            <dt>
              <Users aria-hidden="true" className="text-gold-dark size-5" />
              <span className="sr-only">{copy.home.capacity}</span>
            </dt>
            <dd>
              {formatNumber(capacity, locale)} {copy.home.guests}
            </dd>
          </div>
          <div className="text-heading flex flex-wrap items-baseline gap-x-2">
            <dt>{copy.home.basePrice}</dt>
            <dd className="font-bold">
              <bdi>{formatCurrency(basePriceSyp, locale)}</bdi>
            </dd>
          </div>
        </dl>
        <Link
          to={detailsTo}
          className="hall-card-link text-action mt-4 inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
        >
          {copy.home.hallDetails}
          <span className="sr-only">
            : <bdi>{name}</bdi>
          </span>
          {locale === 'ar' ? (
            <ArrowLeft aria-hidden="true" className="size-4" />
          ) : (
            <ArrowRight aria-hidden="true" className="size-4" />
          )}
        </Link>
      </div>
    </article>
  );
}

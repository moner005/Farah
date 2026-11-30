import { ArrowLeft, ImageOff, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router';
import './hallCard.css';

export type HallCardProps = {
  name: string;
  location: string;
  capacity: number;
  basePriceLabel: string;
  photoUrl?: string;
  detailsTo: string;
};

const formatCapacity = new Intl.NumberFormat('ar-SY');

export function HallCard({
  name,
  location,
  capacity,
  basePriceLabel,
  photoUrl,
  detailsTo,
}: HallCardProps) {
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
        <h3 className="text-midnight text-3xl leading-snug font-bold wrap-anywhere">
          {name}
        </h3>
        <dl className="text-muted mt-3 space-y-2">
          <div className="flex items-start gap-2.5">
            <dt>
              <MapPin aria-hidden="true" className="text-gold-dark size-5" />
              <span className="sr-only">الموقع</span>
            </dt>
            <dd>
              <bdi>{location}</bdi>
            </dd>
          </div>
          <div className="flex items-start gap-2.5">
            <dt>
              <Users aria-hidden="true" className="text-gold-dark size-5" />
              <span className="sr-only">السعة</span>
            </dt>
            <dd>{formatCapacity.format(capacity)} ضيف</dd>
          </div>
          <div className="text-midnight flex flex-wrap items-baseline gap-x-2">
            <dt>السعر الأساسي</dt>
            <dd className="font-bold">
              <bdi>{basePriceLabel}</bdi>
            </dd>
          </div>
        </dl>
        <Link
          to={detailsTo}
          className="text-navy mt-4 inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline"
        >
          تفاصيل القاعة<span className="sr-only">: {name}</span>
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  );
}

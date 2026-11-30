import type { PublicHall } from '@/api/halls';
import type { HallCardProps } from './HallCard';
import { syp, type HallDetails } from './hallDetails';

export function hallCardProps(hall: PublicHall): HallCardProps {
  return {
    name: hall.name,
    location: hall.location,
    capacity: hall.capacity,
    basePriceLabel: syp.format(hall.basePrice),
    photoUrl: hall.photoUrls[0],
    detailsTo: `/halls/${encodeURIComponent(hall.id)}`,
  };
}

export function hallDetailsProps(hall: PublicHall): HallDetails {
  return {
    name: hall.name,
    description: hall.description,
    location: hall.location,
    capacity: hall.capacity,
    basePriceSyp: hall.basePrice,
    photos: hall.photoUrls.map((url, index) => ({
      url,
      alt: `${hall.name}، صورة ${index + 1}`,
    })),
    services: hall.services
      .filter((service) => service.active)
      .map(({ id, name, price }) => ({ id, name, priceSyp: price })),
    startTimes: hall.eventTimes.map(({ time }) => ({ id: time, label: time })),
  };
}

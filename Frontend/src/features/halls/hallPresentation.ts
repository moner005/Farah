import type { PublicHall } from '@/api/halls';
import type { HallCardProps } from './HallCard';
import type { HallDetails } from './hallDetails';

export function hallCardProps(hall: PublicHall): HallCardProps {
  return {
    name: hall.name,
    location: hall.location,
    capacity: hall.capacity,
    basePriceSyp: hall.basePrice,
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
    photos: hall.photoUrls.map((url) => ({
      url,
      alt: hall.name,
    })),
    services: hall.services
      .filter((service) => service.active)
      .map(({ id, name, price }) => ({ id, name, priceSyp: price })),
    startTimes: hall.eventTimes.map(({ time }) => ({ id: time, label: time })),
  };
}

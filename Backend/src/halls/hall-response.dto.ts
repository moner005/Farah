export type HallListingStatus = 'DRAFT' | 'PUBLISHED';
export type HallMealPeriod = 'NONE' | 'LUNCH' | 'DINNER';
export type HallServiceType =
  | 'PHOTOGRAPHY'
  | 'DECOR'
  | 'LUNCH'
  | 'DINNER'
  | 'OTHER';

export interface HallServiceResponse {
  id: string;
  hallId: string;
  name: string;
  type: HallServiceType;
  price: number;
  active: boolean;
}

export interface HallResponse {
  id: string;
  ownerId?: string;
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  contactPhone: string;
  photoUrls: string[];
  eventTimes: Array<{ time: string; mealPeriod: HallMealPeriod }>;
  status: HallListingStatus;
  services: HallServiceResponse[];
}

export function toHallResponse(hall: {
  id: string;
  ownerId?: string;
  name: string;
  description: string;
  location: string;
  capacity: number;
  basePrice: number;
  contactPhone: string;
  photoUrls: string[];
  status: HallListingStatus;
  eventTimes: Array<{ time: string; mealPeriod: HallMealPeriod }>;
  services: HallServiceResponse[];
}, includeOwnerId = false): HallResponse {
  return {
    id: hall.id,
    ...(includeOwnerId && hall.ownerId ? { ownerId: hall.ownerId } : {}),
    name: hall.name,
    description: hall.description,
    location: hall.location,
    capacity: hall.capacity,
    basePrice: hall.basePrice,
    contactPhone: hall.contactPhone,
    photoUrls: [...hall.photoUrls],
    eventTimes: hall.eventTimes.map(({ time, mealPeriod }) => ({
      time,
      mealPeriod,
    })),
    status: hall.status,
    services: hall.services.map((service) => ({
      id: service.id,
      hallId: service.hallId,
      name: service.name,
      type: service.type,
      price: service.price,
      active: service.active,
    })),
  };
}

export function toHallServiceResponse(service: HallServiceResponse): HallServiceResponse {
  return {
    id: service.id,
    hallId: service.hallId,
    name: service.name,
    type: service.type,
    price: service.price,
    active: service.active,
  };
}

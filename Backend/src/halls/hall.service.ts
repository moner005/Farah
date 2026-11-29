import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PublicAccount } from '../auth/account.dto';
import { PrismaService } from '../database/prisma.service';
import { HallLockService, HallTransaction } from './hall-lock.service';
import {
  HallAvailabilityInputDto,
  HallInputDto,
  HallMonthQueryDto,
  HallSearchQueryDto,
  HallServiceInputDto,
} from './hall.dto';
import {
  HallResponse,
  HallServiceResponse,
  toHallResponse,
  toHallServiceResponse,
} from './hall-response.dto';

const MAX_PRICE = 100_000_000;
const LATAKIA_TIME_ZONE = 'Asia/Damascus';

export interface DateAvailabilityResponse {
  date: string;
  status: 'AVAILABLE' | 'BLOCKED' | 'BOOKED';
}

export interface SavedDateAvailabilityResponse {
  date: string;
  status: 'AVAILABLE' | 'BLOCKED';
}

function utcDate(year: number, monthIndex: number, day: number): Date {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, monthIndex, day);
  return date;
}

function dateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function currentLatakiaDate(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: LATAKIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function parseDate(date: string): Date | null {
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = utcDate(year, month - 1, day);
  return dateString(parsed) === date ? parsed : null;
}

function monthBounds(month: string): { start: Date; end: Date } {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: utcDate(year, monthNumber - 1, 1),
    end: utcDate(year, monthNumber, 0),
  };
}

@Injectable()
export class HallService {
  constructor(
    private readonly database: PrismaService,
    private readonly hallLock: HallLockService,
  ) {}

  async listPublicHalls(query: HallSearchQueryDto): Promise<HallResponse[]> {
    const q = query.q;
    const halls = await this.database.client.hall.findMany({
      where: {
        status: 'PUBLISHED',
        owner: { role: 'HALL_OWNER', status: 'ACTIVE' },
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { location: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: {
          where: { active: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    return halls.map((hall) => toHallResponse(hall));
  }

  async getPublicHall(hallId: string): Promise<HallResponse> {
    const hall = await this.database.client.hall.findFirst({
      where: {
        id: hallId,
        status: 'PUBLISHED',
        owner: { role: 'HALL_OWNER', status: 'ACTIVE' },
      },
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: {
          where: { active: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }
    return toHallResponse(hall);
  }

  async listManagedHalls(account: PublicAccount): Promise<HallResponse[]> {
    const halls = await this.database.client.hall.findMany({
      where: account.role === 'SITE_OWNER' ? undefined : { ownerId: account.id },
      orderBy: { createdAt: 'desc' },
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    return halls.map((hall) => toHallResponse(hall, true));
  }

  async createHall(
    owner: PublicAccount,
    input: HallInputDto,
  ): Promise<HallResponse> {
    if (input.status === 'PUBLISHED') {
      throw new BadRequestException('A new hall must be created as a draft.');
    }
    const name = this.requiredString(input.name, 'name');
    const description = this.requiredString(input.description, 'description');
    const location = this.requiredString(input.location, 'location');
    const capacity = this.requiredNumber(input.capacity, 'capacity');
    const basePrice = this.requiredNumber(input.basePrice, 'basePrice');
    const contactPhone = this.requiredString(input.contactPhone, 'contactPhone');
    this.validatePrices(basePrice);
    this.validateEventTimes(input.eventTimes ?? []);

    const hall = await this.database.client.hall.create({
      data: {
        ownerId: owner.id,
        name,
        description,
        location,
        capacity,
        basePrice,
        contactPhone,
        photoUrls: input.photoUrls ?? [],
        status: 'DRAFT',
        eventTimes: {
          create: (input.eventTimes ?? []).map(({ time, mealPeriod }) => ({
            time,
            mealPeriod,
          })),
        },
      },
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: true,
      },
    });
    return toHallResponse(hall, true);
  }

  async getManagedHall(
    hallId: string,
    account: PublicAccount,
  ): Promise<HallResponse> {
    const hall = await this.database.client.hall.findFirst({
      where: this.managedHallWhere(hallId, account),
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }
    return toHallResponse(hall, true);
  }

  async updateHall(
    hallId: string,
    account: PublicAccount,
    input: HallInputDto,
  ): Promise<HallResponse> {
    const data: {
      name?: string;
      description?: string;
      location?: string;
      capacity?: number;
      basePrice?: number;
      contactPhone?: string;
      photoUrls?: string[];
      status?: 'DRAFT' | 'PUBLISHED';
    } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.description !== undefined) data.description = input.description;
    if (input.location !== undefined) data.location = input.location;
    if (input.capacity !== undefined) data.capacity = input.capacity;
    if (input.basePrice !== undefined) data.basePrice = input.basePrice;
    if (input.contactPhone !== undefined) data.contactPhone = input.contactPhone;
    if (input.photoUrls !== undefined) data.photoUrls = input.photoUrls;
    if (input.status !== undefined) data.status = input.status;
    if (Object.keys(data).length === 0 && input.eventTimes === undefined) {
      throw new BadRequestException('Provide at least one hall field to update.');
    }
    if (input.basePrice !== undefined) this.validatePrices(input.basePrice);
    if (input.eventTimes !== undefined) this.validateEventTimes(input.eventTimes);

    return this.hallLock.withManagedHallLock(
      hallId,
      account.id,
      async (tx, hall) => {
        const finalStatus = input.status ?? hall.status;
        if (finalStatus === 'PUBLISHED') {
          const eventTimeCount =
            input.eventTimes?.length ??
            (await tx.hallEventTime.count({ where: { hallId } }));
          if (eventTimeCount === 0) {
            throw new BadRequestException(
              'At least one event time is required to publish a hall.',
            );
          }
        }

        if (input.eventTimes !== undefined) {
          await tx.hallEventTime.deleteMany({ where: { hallId } });
          if (input.eventTimes.length > 0) {
            await tx.hallEventTime.createMany({
              data: input.eventTimes.map(({ time, mealPeriod }) => ({
                hallId,
                time,
                mealPeriod,
              })),
            });
          }
        }

        if (Object.keys(data).length > 0) {
          await tx.hall.update({ where: { id: hallId }, data });
        }
        return this.readHallDetails(tx, hallId);
      },
    );
  }

  async getPublicAvailability(
    hallId: string,
    query: HallMonthQueryDto,
  ): Promise<DateAvailabilityResponse[]> {
    const hall = await this.database.client.hall.findFirst({
      where: {
        id: hallId,
        status: 'PUBLISHED',
        owner: { role: 'HALL_OWNER', status: 'ACTIVE' },
      },
      select: { id: true },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }
    return this.readAvailability(hallId, query.month);
  }

  async getManagedAvailability(
    hallId: string,
    account: PublicAccount,
    query: HallMonthQueryDto,
  ): Promise<DateAvailabilityResponse[]> {
    const hall = await this.database.client.hall.findFirst({
      where: this.managedHallWhere(hallId, account),
      select: { id: true },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }
    return this.readAvailability(hallId, query.month);
  }

  async setAvailability(
    hallId: string,
    dateText: string,
    account: PublicAccount,
    input: HallAvailabilityInputDto,
  ): Promise<SavedDateAvailabilityResponse> {
    const date = parseDate(dateText);
    if (!date) {
      throw new BadRequestException('The date must be a real YYYY-MM-DD date.');
    }
    if (dateText < currentLatakiaDate()) {
      throw new BadRequestException('Past dates cannot be changed.');
    }

    return this.hallLock.withManagedHallLock(
      hallId,
      account.id,
      async (tx) => {
        const reservation = await tx.hallReservation.findUnique({
          where: { hallId_eventDate: { hallId, eventDate: date } },
          select: { id: true },
        });
        if (reservation) {
          throw new ConflictException('A booked date cannot be changed.');
        }
        await tx.hallAvailability.upsert({
          where: { hallId_date: { hallId, date } },
          create: { hallId, date, available: input.available },
          update: { available: input.available },
        });
        return {
          date: dateText,
          status: input.available ? 'AVAILABLE' : 'BLOCKED',
        };
      },
    );
  }

  async createService(
    hallId: string,
    account: PublicAccount,
    input: HallServiceInputDto,
  ): Promise<HallServiceResponse> {
    const name = this.requiredString(input.name, 'name');
    const type = this.requiredString(input.type, 'type');
    const price = this.requiredNumber(input.price, 'price');
    this.validatePrices(price, true);

    return this.hallLock.withManagedHallLock(
      hallId,
      account.id,
      async (tx) => {
        const service = await tx.hallService.create({
          data: {
            hallId,
            name,
            type,
            price,
            active: input.active ?? true,
          },
        });
        return toHallServiceResponse(service);
      },
    );
  }

  async updateService(
    hallId: string,
    serviceId: string,
    account: PublicAccount,
    input: HallServiceInputDto,
  ): Promise<HallServiceResponse> {
    const data: {
      name?: string;
      type?: HallServiceInputDto['type'];
      price?: number;
      active?: boolean;
    } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.type !== undefined) data.type = input.type;
    if (input.price !== undefined) data.price = input.price;
    if (input.active !== undefined) data.active = input.active;
    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Provide at least one service field to update.');
    }
    if (input.price !== undefined) this.validatePrices(input.price, true);

    return this.hallLock.withManagedHallLock(
      hallId,
      account.id,
      async (tx) => {
        const [service] = await tx.hallService.updateManyAndReturn({
          where: { id: serviceId, hallId },
          data,
        });
        if (!service) {
          throw new NotFoundException('The service was not found.');
        }
        return toHallServiceResponse(service);
      },
    );
  }

  private async readAvailability(
    hallId: string,
    month: string,
  ): Promise<DateAvailabilityResponse[]> {
    const { start, end } = monthBounds(month);
    const records = await this.database.client.hallAvailability.findMany({
      where: { hallId, date: { gte: start, lte: end } },
    });
    const reservations = await this.database.client.hallReservation.findMany({
      where: { hallId, eventDate: { gte: start, lte: end } },
      select: { eventDate: true },
    });
    const overrides = new Map(
      records.map((record) => [dateString(record.date), record.available]),
    );
    const bookedDates = new Set(
      reservations.map((reservation) => dateString(reservation.eventDate)),
    );
    const today = currentLatakiaDate();
    const result: DateAvailabilityResponse[] = [];
    for (let day = 1; day <= end.getUTCDate(); day += 1) {
      const date = dateString(utcDate(start.getUTCFullYear(), start.getUTCMonth(), day));
      const isAvailable = date >= today && overrides.get(date) === true;
      result.push({
        date,
        status: bookedDates.has(date)
          ? 'BOOKED'
          : isAvailable
            ? 'AVAILABLE'
            : 'BLOCKED',
      });
    }
    return result;
  }

  private async readHallDetails(
    tx: HallTransaction,
    hallId: string,
  ): Promise<HallResponse> {
    const hall = await tx.hall.findUnique({
      where: { id: hallId },
      include: {
        eventTimes: { orderBy: { time: 'asc' } },
        services: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }
    return toHallResponse(hall, true);
  }

  private managedHallWhere(hallId: string, account: PublicAccount) {
    return {
      id: hallId,
      ...(account.role === 'SITE_OWNER' ? {} : { ownerId: account.id }),
    };
  }

  private requiredString<T extends string>(
    value: T | undefined,
    field: string,
  ): T {
    if (value === undefined || value.trim().length === 0) {
      throw new BadRequestException(`${field} is required.`);
    }
    return value;
  }

  private requiredNumber(value: number | undefined, field: string): number {
    if (value === undefined || !Number.isInteger(value)) {
      throw new BadRequestException(`${field} is required.`);
    }
    return value;
  }

  private validatePrices(price: number, allowZero = false): void {
    const lowerBound = allowZero ? 0 : 1;
    if (!Number.isInteger(price) || price < lowerBound || price > MAX_PRICE) {
      throw new BadRequestException(
        `Price must be a whole SYP amount between ${lowerBound} and ${MAX_PRICE}.`,
      );
    }
  }

  private validateEventTimes(
    eventTimes: Array<{ time: string; mealPeriod: string }>,
  ): void {
    const times = new Set(eventTimes.map(({ time }) => time));
    if (times.size !== eventTimes.length) {
      throw new BadRequestException('Event times must be unique.');
    }
  }
}

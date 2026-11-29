import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { PublicAccount } from '../auth/account.dto';
import { PrismaService } from '../database/prisma.service';
import { HallLockService, HallTransaction } from '../halls/hall-lock.service';
import {
  ReservationCheckoutDto,
  ReservationMonthQueryDto,
  ReservationSelectionDto,
  SiteReservationQueryDto,
} from './reservation.dto';

const TIME_ZONE = 'Asia/Damascus';
const MAX_PRICE = 100_000_000;

export interface ReservationServiceResponse {
  id: string;
  name: string;
  type: 'PHOTOGRAPHY' | 'DECOR' | 'LUNCH' | 'DINNER' | 'OTHER';
  price: number;
}

export interface ReservationResponse {
  id: string;
  reference: string;
  hallId: string;
  hallName: string;
  customerName: string;
  customerPhone: string;
  eventDate: string;
  eventTime: string;
  status: 'CONFIRMED';
  basePrice: number;
  services: ReservationServiceResponse[];
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  paymentMethod: 'SHAM_CASH';
  paidAt: string;
}

export interface ReservationQuoteResponse {
  hallId: string;
  hallName: string;
  eventDate: string;
  eventTime: string;
  basePrice: number;
  services: ReservationServiceResponse[];
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  quoteVersion: string;
}

export interface CheckoutResponse {
  paymentStatus: 'SUCCEEDED' | 'FAILED' | 'CANCELLED';
  reservation: ReservationResponse | null;
}

interface QuoteContext {
  hallId: string;
  hallName: string;
  eventDate: Date;
  eventDateText: string;
  eventTime: string;
  basePrice: number;
  services: ReservationServiceResponse[];
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  quoteVersion: string;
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

function parseRealDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const parsed = utcDate(year, month - 1, day);
  return dateString(parsed) === value ? parsed : null;
}

function localDateAndTime(now = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function monthDates(month: string): { start: Date; end: Date } {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    start: utcDate(year, monthNumber - 1, 1),
    end: utcDate(year, monthNumber, 0),
  };
}

function serviceResponse(service: {
  id: string;
  name: string;
  type: ReservationServiceResponse['type'];
  price: number;
}): ReservationServiceResponse {
  return {
    id: service.id,
    name: service.name,
    type: service.type,
    price: service.price,
  };
}

function reservationResponse(reservation: {
  id: string;
  reference: string;
  hallId: string;
  hallName: string;
  customerName: string;
  customerPhone: string;
  eventDate: Date;
  eventTime: string;
  status: 'CONFIRMED';
  basePrice: number;
  totalPrice: number;
  depositAmount: number;
  remainingBalance: number;
  paymentMethod: 'SHAM_CASH';
  paidAt: Date;
  services: Array<{
    sourceServiceId: string;
    name: string;
    type: ReservationServiceResponse['type'];
    price: number;
  }>;
}): ReservationResponse {
  return {
    id: reservation.id,
    reference: reservation.reference,
    hallId: reservation.hallId,
    hallName: reservation.hallName,
    customerName: reservation.customerName,
    customerPhone: reservation.customerPhone,
    eventDate: dateString(reservation.eventDate),
    eventTime: reservation.eventTime,
    status: reservation.status,
    basePrice: reservation.basePrice,
    services: reservation.services
      .map((service) => ({
        id: service.sourceServiceId,
        name: service.name,
        type: service.type,
        price: service.price,
      }))
      .sort((left, right) => left.id.localeCompare(right.id)),
    totalPrice: reservation.totalPrice,
    depositAmount: reservation.depositAmount,
    remainingBalance: reservation.remainingBalance,
    paymentMethod: reservation.paymentMethod,
    paidAt: reservation.paidAt.toISOString(),
  };
}

@Injectable()
export class ReservationsService {
  constructor(
    private readonly database: PrismaService,
    private readonly hallLock: HallLockService,
  ) {}

  async quote(input: ReservationSelectionDto): Promise<ReservationQuoteResponse> {
    const selection = this.normalizeSelection(input);
    const context = await this.hallLock.withHallLock(selection.hallId, (tx) =>
      this.buildQuote(tx, selection),
    );
    return this.toQuoteResponse(context);
  }

  async checkout(
    account: PublicAccount,
    idempotencyKey: string | undefined,
    input: ReservationCheckoutDto,
  ): Promise<CheckoutResponse> {
    if (
      typeof idempotencyKey !== 'string' ||
      idempotencyKey.trim().length === 0 ||
      idempotencyKey.length > 128
    ) {
      throw new BadRequestException('A valid Idempotency-Key header is required.');
    }
    const key = idempotencyKey.trim();
    const selection = this.normalizeSelection(input);
    const fingerprint = createHash('sha256')
      .update(
        JSON.stringify({
          ...selection,
          quoteVersion: input.quoteVersion,
          outcome: input.outcome,
          customerName: input.customerName ?? null,
          customerPhone: input.customerPhone ?? null,
        }),
      )
      .digest('hex');

    const saved = await this.database.client.hallReservation.findUnique({
      where: {
        customerId_idempotencyKey: {
          customerId: account.id,
          idempotencyKey: key,
        },
      },
      include: { services: true },
    });
    if (saved) {
      if (saved.requestFingerprint !== fingerprint) {
        throw new ConflictException('The idempotency key was used with different input.');
      }
      return { paymentStatus: 'SUCCEEDED', reservation: reservationResponse(saved) };
    }

    if (process.env.SHAM_CASH_SIMULATION !== 'true') {
      throw new ServiceUnavailableException('Simulated checkout is disabled.');
    }

    try {
      return await this.hallLock.withHallLock(
        selection.hallId,
        async (tx) => {
          const prior = await tx.hallReservation.findUnique({
            where: { customerId_idempotencyKey: { customerId: account.id, idempotencyKey: key } },
            include: { services: true },
          });
          if (prior) {
            if (prior.requestFingerprint !== fingerprint) {
              throw new ConflictException('The idempotency key was used with different input.');
            }
            return { paymentStatus: 'SUCCEEDED', reservation: reservationResponse(prior) };
          }

          const context = await this.buildQuote(tx, selection);
          if (context.quoteVersion !== input.quoteVersion) {
            throw new ConflictException('The quote is outdated. Request a new quote.');
          }
          if (input.outcome !== 'SUCCEEDED') {
            return { paymentStatus: input.outcome, reservation: null };
          }

          const now = new Date();
          const created = await tx.hallReservation.create({
            data: {
              reference: `FRH-${randomUUID().toUpperCase()}`,
              hallId: context.hallId,
              customerId: account.id,
              hallName: context.hallName,
              customerName: input.customerName ?? account.name,
              customerPhone: input.customerPhone ?? account.phone,
              eventDate: context.eventDate,
              eventTime: context.eventTime,
              basePrice: context.basePrice,
              totalPrice: context.totalPrice,
              depositAmount: context.depositAmount,
              remainingBalance: context.remainingBalance,
              quoteVersion: context.quoteVersion,
              idempotencyKey: key,
              requestFingerprint: fingerprint,
              paidAt: now,
              services: {
                create: context.services.map((service) => ({
                  sourceServiceId: service.id,
                  name: service.name,
                  type: service.type,
                  price: service.price,
                })),
              },
              payment: {
                create: {
                  method: 'SHAM_CASH',
                  status: 'SUCCEEDED',
                  amount: context.depositAmount,
                  paidAt: now,
                },
              },
            },
            include: { services: true },
          });
          return { paymentStatus: 'SUCCEEDED', reservation: reservationResponse(created) };
        },
      );
    } catch (error) {
      if (this.isUniqueConflict(error)) {
        const prior = await this.database.client.hallReservation.findUnique({
          where: { customerId_idempotencyKey: { customerId: account.id, idempotencyKey: key } },
          include: { services: true },
        });
        if (prior && prior.requestFingerprint === fingerprint) {
          return { paymentStatus: 'SUCCEEDED', reservation: reservationResponse(prior) };
        }
        throw new ConflictException('The date is already reserved or the idempotency key conflicts.');
      }
      throw error;
    }
  }

  async listCustomerReservations(customerId: string): Promise<ReservationResponse[]> {
    const reservations = await this.database.client.hallReservation.findMany({
      where: { customerId },
      include: { services: true },
      orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
    });
    return reservations.map(reservationResponse);
  }

  async getCustomerReservation(
    customerId: string,
    reservationId: string,
  ): Promise<ReservationResponse> {
    const reservation = await this.database.client.hallReservation.findFirst({
      where: { id: reservationId, customerId },
      include: { services: true },
    });
    if (!reservation) throw new NotFoundException('The reservation was not found.');
    return reservationResponse(reservation);
  }

  async listManagedHallReservations(
    hallId: string,
    account: PublicAccount,
    query: ReservationMonthQueryDto,
  ): Promise<ReservationResponse[]> {
    await this.assertManagedHall(hallId, account);
    const dates = query.month ? monthDates(query.month) : undefined;
    const reservations = await this.database.client.hallReservation.findMany({
      where: {
        hallId,
        ...(dates ? { eventDate: { gte: dates.start, lte: dates.end } } : {}),
      },
      include: { services: true },
      orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
    });
    return reservations.map(reservationResponse);
  }

  async managedHallReport(
    hallId: string,
    account: PublicAccount,
    month: string,
  ): Promise<{
    hallId: string;
    month: string;
    bookingCount: number;
    depositsCollected: number;
    outstandingBalance: number;
  }> {
    await this.assertManagedHall(hallId, account);
    const { start, end } = monthDates(month);
    const [totals] = await this.database.client.$queryRaw<
      Array<{ bookingCount: bigint; outstandingBalance: bigint; depositsCollected: bigint }>
    >`
      SELECT events."bookingCount", events."outstandingBalance", deposits."depositsCollected"
      FROM (
        SELECT COUNT(*)::bigint AS "bookingCount",
          COALESCE(SUM("remaining_balance"), 0)::bigint AS "outstandingBalance"
        FROM "hall_reservations"
        WHERE "hall_id" = ${hallId}::uuid
          AND "event_date" >= ${dateString(start)}::date
          AND "event_date" <= ${dateString(end)}::date
      ) events
      CROSS JOIN (
        SELECT COALESCE(SUM(p."amount"), 0)::bigint AS "depositsCollected"
        FROM "reservation_payments" p
        JOIN "hall_reservations" r ON r."id" = p."reservation_id"
        WHERE r."hall_id" = ${hallId}::uuid
          AND p."paid_at" >= (${dateString(start)}::date::timestamp AT TIME ZONE 'Asia/Damascus')
          AND p."paid_at" < ((${dateString(end)}::date + 1)::timestamp AT TIME ZONE 'Asia/Damascus')
          AND p."status" = 'SUCCEEDED'
      ) deposits
    `;
    return {
      hallId,
      month,
      bookingCount: Number(totals.bookingCount),
      depositsCollected: Number(totals.depositsCollected),
      outstandingBalance: Number(totals.outstandingBalance),
    };
  }

  async listSiteReservations(
    query: SiteReservationQueryDto,
  ): Promise<ReservationResponse[]> {
    const dates = query.month ? monthDates(query.month) : undefined;
    const reservations = await this.database.client.hallReservation.findMany({
      where: {
        ...(query.hallId ? { hallId: query.hallId } : {}),
        ...(query.ownerId ? { hall: { ownerId: query.ownerId } } : {}),
        ...(dates ? { eventDate: { gte: dates.start, lte: dates.end } } : {}),
      },
      include: { services: true },
      orderBy: [{ eventDate: 'asc' }, { createdAt: 'desc' }],
    });
    return reservations.map(reservationResponse);
  }

  private async buildQuote(
    tx: HallTransaction,
    selection: {
      hallId: string;
      eventDateText: string;
      eventDate: Date;
      eventTime: string;
      serviceIds: string[];
    },
  ): Promise<QuoteContext> {
    const today = localDateAndTime();
    if (
      selection.eventDateText < today.date ||
      (selection.eventDateText === today.date && selection.eventTime <= today.time)
    ) {
      throw new ConflictException('The event time must be in the future.');
    }

    const hall = await tx.hall.findFirst({
      where: {
        id: selection.hallId,
        status: 'PUBLISHED',
        owner: { role: 'HALL_OWNER', status: 'ACTIVE' },
      },
      include: {
        eventTimes: true,
        services: {
          where: { id: { in: selection.serviceIds }, active: true },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!hall) throw new ConflictException('This hall is not available for reservations.');
    const eventTime = hall.eventTimes.find((entry) => entry.time === selection.eventTime);
    if (!eventTime) {
      throw new ConflictException('The event time is not offered by this hall.');
    }
    const availability = await tx.hallAvailability.findUnique({
      where: { hallId_date: { hallId: selection.hallId, date: selection.eventDate } },
    });
    if (!availability?.available) {
      throw new ConflictException('The hall is not open on this date.');
    }
    const booked = await tx.hallReservation.findUnique({
      where: {
        hallId_eventDate: {
          hallId: selection.hallId,
          eventDate: selection.eventDate,
        },
      },
      select: { id: true },
    });
    if (booked) throw new ConflictException('The hall is already reserved on this date.');
    if (hall.services.length !== selection.serviceIds.length) {
      throw new ConflictException('A selected service is unavailable.');
    }

    const selectedMeals = hall.services.filter(
      (service) => service.type === 'LUNCH' || service.type === 'DINNER',
    );
    if (selectedMeals.length > 1) {
      throw new ConflictException('Select no more than one meal service.');
    }
    if (selectedMeals.some((service) => service.type !== eventTime.mealPeriod)) {
      throw new ConflictException('The selected meal does not match the event time.');
    }

    const services = hall.services.map(serviceResponse);
    const totalPrice = hall.basePrice + services.reduce((sum, service) => sum + service.price, 0);
    if (!Number.isSafeInteger(totalPrice) || totalPrice > 2_147_483_647) {
      throw new BadRequestException('The total price is outside the supported range.');
    }
    const depositAmount = Math.ceil(totalPrice / 5);
    const quoteCanonical = {
      hallId: hall.id,
      hallName: hall.name,
      eventDate: selection.eventDateText,
      eventTime: selection.eventTime,
      basePrice: hall.basePrice,
      services,
      totalPrice,
    };
    const quoteVersion = createHash('sha256')
      .update(JSON.stringify(quoteCanonical))
      .digest('hex');

    return {
      hallId: hall.id,
      hallName: hall.name,
      eventDate: selection.eventDate,
      eventDateText: selection.eventDateText,
      eventTime: selection.eventTime,
      basePrice: hall.basePrice,
      services,
      totalPrice,
      depositAmount,
      remainingBalance: totalPrice - depositAmount,
      quoteVersion,
    };
  }

  private toQuoteResponse(context: QuoteContext): ReservationQuoteResponse {
    return {
      hallId: context.hallId,
      hallName: context.hallName,
      eventDate: context.eventDateText,
      eventTime: context.eventTime,
      basePrice: context.basePrice,
      services: context.services,
      totalPrice: context.totalPrice,
      depositAmount: context.depositAmount,
      remainingBalance: context.remainingBalance,
      quoteVersion: context.quoteVersion,
    };
  }

  private normalizeSelection(input: ReservationSelectionDto) {
    const eventDate = parseRealDate(input.eventDate);
    if (!eventDate) throw new BadRequestException('The event date must be a real date.');
    const serviceIds = input.serviceIds.map((id) => id.toLowerCase()).sort();
    if (new Set(serviceIds).size !== serviceIds.length) {
      throw new BadRequestException('Service IDs must be unique.');
    }
    return {
      hallId: input.hallId.toLowerCase(),
      eventDateText: input.eventDate,
      eventDate,
      eventTime: input.eventTime,
      serviceIds,
    };
  }

  private async assertManagedHall(hallId: string, account: PublicAccount): Promise<void> {
    const where = {
      id: hallId,
      ...(account.role === 'SITE_OWNER' ? {} : { ownerId: account.id }),
    };
    const hall = await this.database.client.hall.findFirst({ where, select: { id: true } });
    if (!hall) throw new NotFoundException('The hall was not found.');
  }

  private isUniqueConflict(error: unknown): boolean {
    return Boolean(
      error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code?: unknown }).code === 'P2002',
    );
  }
}

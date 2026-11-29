import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';

export interface LockedHall {
  id: string;
  ownerId: string;
  status: 'DRAFT' | 'PUBLISHED';
}

export type HallTransaction = Prisma.TransactionClient;

@Injectable()
export class HallLockService {
  constructor(private readonly database: PrismaService) {}

  async withHallLock<T>(
    hallId: string,
    operation: (tx: HallTransaction, hall: LockedHall) => Promise<T>,
  ): Promise<T> {
    return this.database.client.$transaction(async (tx) => {
      const hall = await this.lockHall(tx, hallId);
      return operation(tx, hall);
    });
  }

  async withManagedHallLock<T>(
    hallId: string,
    actorId: string,
    operation: (tx: HallTransaction, hall: LockedHall) => Promise<T>,
  ): Promise<T> {
    return this.database.client.$transaction(async (tx) => {
      const hall = await this.lockHall(tx, hallId);
      const actor = await tx.account.findUnique({
        where: { id: actorId },
        select: { role: true, status: true },
      });

      if (!actor || actor.status !== 'ACTIVE') {
        throw new UnauthorizedException('The account is unavailable.');
      }
      if (actor.role !== 'SITE_OWNER' && !(actor.role === 'HALL_OWNER' && hall.ownerId === actorId)) {
        throw new NotFoundException('The hall was not found.');
      }

      return operation(tx, hall);
    });
  }

  private async lockHall(
    tx: HallTransaction,
    hallId: string,
  ): Promise<LockedHall> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "halls"
      WHERE "id" = ${hallId}::uuid
      FOR UPDATE
    `;

    if (locked.length === 0) {
      throw new NotFoundException('The hall was not found.');
    }

    const hall = await tx.hall.findUnique({
      where: { id: hallId },
      select: { id: true, ownerId: true, status: true },
    });
    if (!hall) {
      throw new NotFoundException('The hall was not found.');
    }

    return hall;
  }
}

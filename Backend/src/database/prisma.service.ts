import {
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private clientInstance: PrismaClient | undefined;

  get client(): PrismaClient {
    if (this.clientInstance) {
      return this.clientInstance;
    }

    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error(
        'DATABASE_URL must be configured before accessing the database.',
      );
    }

    this.clientInstance = new PrismaClient({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
    });

    return this.clientInstance;
  }

  async onModuleDestroy(): Promise<void> {
    await this.clientInstance?.$disconnect();
  }
}

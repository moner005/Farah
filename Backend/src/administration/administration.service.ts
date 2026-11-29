import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PublicAccount } from '../auth/account.dto';
import {
  CreateHallOwnerApplicationDto,
  ListAccountsDto,
  ListHallOwnerApplicationsDto,
  ReviewHallOwnerApplicationDto,
  UpdateAccountDto,
} from './admin.dto';
import {
  HallOwnerApplicationResponse,
  OwnHallOwnerApplicationResponse,
  toAccountResponse,
  toApplicationResponse,
} from './administration.dto';

@Injectable()
export class AdministrationService {
  constructor(private readonly database: PrismaService) {}

  async createHallOwnerApplication(
    accountId: string,
    input: CreateHallOwnerApplicationDto,
  ): Promise<HallOwnerApplicationResponse> {
    try {
      const application = await this.database.client.hallOwnerApplication.create({
        data: {
          applicantId: accountId,
          hallName: input.hallName,
          location: input.location,
          contactPhone: input.contactPhone,
        },
      });
      return toApplicationResponse(application);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('This account already has an application.');
      }
      throw error;
    }
  }

  async getOwnHallOwnerApplication(
    accountId: string,
  ): Promise<OwnHallOwnerApplicationResponse> {
    const application = await this.database.client.hallOwnerApplication.findUnique({
      where: { applicantId: accountId },
    });
    return {
      application: application ? toApplicationResponse(application) : null,
    };
  }

  async listHallOwnerApplications(
    filters: ListHallOwnerApplicationsDto,
  ): Promise<HallOwnerApplicationResponse[]> {
    const applications = await this.database.client.hallOwnerApplication.findMany({
      where: filters.status ? { status: filters.status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return applications.map(toApplicationResponse);
  }

  async reviewHallOwnerApplication(
    applicationId: string,
    input: ReviewHallOwnerApplicationDto,
  ): Promise<HallOwnerApplicationResponse> {
    if (input.decision === 'REJECTED' && !input.reason) {
      throw new BadRequestException('A rejection reason is required.');
    }

    const application = await this.database.client.$transaction(async (tx) => {
        await tx.$queryRaw<Array<{ id: string }>>`
          SELECT "id" FROM "hall_owner_applications"
          WHERE "id" = ${applicationId}::uuid
          FOR UPDATE
        `;

        const saved = await tx.hallOwnerApplication.findUnique({
          where: { id: applicationId },
        });
        if (!saved) {
          throw new NotFoundException('The application was not found.');
        }

        if (saved.status !== 'PENDING') {
          const sameDecision = saved.status === input.decision;
          const sameRejectionReason =
            input.decision !== 'REJECTED' || saved.reason === input.reason;
          if (sameDecision && sameRejectionReason) {
            return saved;
          }
          throw new ConflictException('The application has a different saved decision.');
        }

        if (input.decision === 'APPROVED') {
          const promoted = await tx.account.updateMany({
            where: {
              id: saved.applicantId,
              role: 'CUSTOMER',
              status: 'ACTIVE',
            },
            data: { role: 'HALL_OWNER' },
          });
          if (promoted.count !== 1) {
            throw new ConflictException('The applicant is no longer eligible.');
          }
        }

        const [reviewed] = await tx.hallOwnerApplication.updateManyAndReturn({
          where: { id: saved.id, status: 'PENDING' },
          data: {
            status: input.decision,
            reason: input.decision === 'REJECTED' ? input.reason! : null,
            reviewedAt: new Date(),
          },
        });
        if (!reviewed) {
          throw new ConflictException('The application was reviewed concurrently.');
        }

        return reviewed;
    });

    return toApplicationResponse(application);
  }

  async listAccounts(filters: ListAccountsDto): Promise<PublicAccount[]> {
    const accounts = await this.database.client.account.findMany({
      where: {
        ...(filters.role ? { role: filters.role } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        status: true,
      },
    });
    return accounts.map(toAccountResponse);
  }

  async updateAccount(
    accountId: string,
    siteOwnerId: string,
    input: UpdateAccountDto,
  ): Promise<PublicAccount> {
    const data: { name?: string; phone?: string; status?: 'ACTIVE' | 'SUSPENDED' } = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.status !== undefined) data.status = input.status;
    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Provide an account field to update.');
    }
    if (
      accountId.toLowerCase() === siteOwnerId.toLowerCase() &&
      input.status === 'SUSPENDED'
    ) {
      throw new BadRequestException('The site owner cannot suspend their own account.');
    }

    const [account] = await this.database.client.account.updateManyAndReturn({
      where: { id: accountId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        status: true,
      },
    });
    if (!account) {
      throw new NotFoundException('The account was not found.');
    }
    return toAccountResponse(account);
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}

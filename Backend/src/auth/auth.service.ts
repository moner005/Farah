import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { PublicAccount, SessionResponse } from './account.dto';
import { CredentialsDto } from './credentials.dto';
import { RegistrationDto } from './registration.dto';
import { UpdateProfileDto } from './update-profile.dto';
import { hashPassword, normalizeEmail, verifyPassword } from './password';
import {
  ACCESS_TOKEN_LIFETIME_SECONDS,
  JwtTokenService,
} from './jwt-token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: PrismaService,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  async register(input: RegistrationDto): Promise<SessionResponse> {
    this.jwtTokenService.assertConfigured();

    const passwordHash = await hashPassword(input.password);
    try {
      const account = await this.database.client.account.create({
        data: {
          email: normalizeEmail(input.email),
          name: input.name,
          phone: input.phone,
          passwordHash,
        },
      });

      return this.createSession(account);
    } catch (error) {
      if (this.isUniqueConstraintError(error)) {
        throw new ConflictException('An account already uses this email.');
      }

      throw error;
    }
  }

  async login(input: CredentialsDto): Promise<SessionResponse> {
    const account = await this.database.client.account.findUnique({
      where: { email: normalizeEmail(input.email) },
    });

    if (!account) {
      await hashPassword(input.password);
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const passwordMatches = await verifyPassword(
      input.password,
      account.passwordHash,
    );
    if (!passwordMatches || account.status !== 'ACTIVE') {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    this.jwtTokenService.assertConfigured();
    return this.createSession(account);
  }

  async findActiveAccount(accountId: string): Promise<PublicAccount | null> {
    const account = await this.database.client.account.findFirst({
      where: { id: accountId, status: 'ACTIVE' },
    });

    return account ? this.toPublicAccount(account) : null;
  }

  async updateProfile(
    accountId: string,
    input: UpdateProfileDto,
  ): Promise<PublicAccount> {
    const update: { name?: string; phone?: string } = {};
    if (input.name !== undefined) {
      update.name = input.name;
    }
    if (input.phone !== undefined) {
      update.phone = input.phone;
    }

    if (Object.keys(update).length === 0) {
      throw new BadRequestException('Provide a name or phone to update.');
    }

    const [account] = await this.database.client.account.updateManyAndReturn({
      where: { id: accountId, status: 'ACTIVE' },
      data: update,
    });

    if (!account) {
      throw new UnauthorizedException('The account is unavailable.');
    }

    return this.toPublicAccount(account);
  }

  private async createSession(account: PublicAccount): Promise<SessionResponse> {
    const accessToken = await this.jwtTokenService.sign(account.id);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_LIFETIME_SECONDS,
      user: this.toPublicAccount(account),
    };
  }

  private toPublicAccount(account: PublicAccount): PublicAccount {
    return {
      id: account.id,
      email: account.email,
      name: account.name,
      phone: account.phone,
      role: account.role,
      status: account.status,
    };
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

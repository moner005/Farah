import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { JwtService } from '@nestjs/jwt';

const TOKEN_LIFETIME_SECONDS = 3600;
const TOKEN_ISSUER = 'farah-api';
const TOKEN_AUDIENCE = 'farah-frontend';

interface AccessTokenPayload {
  sub?: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
}

@Injectable()
export class JwtTokenService {
  constructor(private readonly jwtService: JwtService) {}

  assertConfigured(): void {
    this.getSecret();
  }

  sign(accountId: string): Promise<string> {
    return this.jwtService.signAsync(
      {},
      {
        secret: this.getSecret(),
        algorithm: 'HS256',
        expiresIn: TOKEN_LIFETIME_SECONDS,
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        subject: accountId,
      },
    );
  }

  async verify(token: string): Promise<string> {
    const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(
      token,
      {
        secret: this.getSecret(),
        algorithms: ['HS256'],
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      },
    );

    if (
      typeof payload.sub !== 'string' ||
      !isUUID(payload.sub) ||
      payload.iss !== TOKEN_ISSUER ||
      payload.aud !== TOKEN_AUDIENCE ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new Error('Token subject is missing');
    }

    return payload.sub;
  }

  private getSecret(): string {
    const secret = process.env.JWT_SECRET;

    if (
      !secret ||
      secret.trim().length === 0 ||
      Buffer.byteLength(secret, 'utf8') < 32
    ) {
      throw new InternalServerErrorException(
        'Authentication signing is not configured.',
      );
    }

    return secret;
  }
}

export const ACCESS_TOKEN_LIFETIME_SECONDS = TOKEN_LIFETIME_SECONDS;

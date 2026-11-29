import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticatedRequest } from './authenticated-request';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt-token.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const match = authorization?.match(/^Bearer ([^\s]+)$/i);

    if (!match) {
      throw new UnauthorizedException('A valid bearer token is required.');
    }

    let accountId: string;
    try {
      accountId = await this.jwtTokenService.verify(match[1]);
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }

      throw new UnauthorizedException('The bearer token is invalid or expired.');
    }

    const account = await this.authService.findActiveAccount(accountId);
    if (!account) {
      throw new UnauthorizedException('The account is unavailable.');
    }

    request.currentAccount = account;
    return true;
  }
}

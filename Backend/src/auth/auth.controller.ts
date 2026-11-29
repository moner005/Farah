import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { CurrentAccount } from './current-account.decorator';
import { PublicAccount, SessionResponse } from './account.dto';
import { CredentialsDto } from './credentials.dto';
import { RegistrationDto } from './registration.dto';
import { UpdateProfileDto } from './update-profile.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() input: RegistrationDto): Promise<SessionResponse> {
    return this.authService.register(input);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() input: CredentialsDto): Promise<SessionResponse> {
    return this.authService.login(input);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getCurrentAccount(
    @CurrentAccount() account: PublicAccount,
  ): PublicAccount {
    return account;
  }

  @Patch('me')
  @UseGuards(AuthGuard)
  updateCurrentAccount(
    @CurrentAccount() account: PublicAccount,
    @Body() input: UpdateProfileDto,
  ): Promise<PublicAccount> {
    return this.authService.updateProfile(account.id, input);
  }
}

import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentAccount } from '../auth/current-account.decorator';
import { PublicAccount } from '../auth/account.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  CreateHallOwnerApplicationDto,
} from './admin.dto';
import { AdministrationService } from './administration.service';

@Controller('hall-owner/applications')
@UseGuards(AuthGuard, RolesGuard)
export class HallOwnerController {
  constructor(private readonly administration: AdministrationService) {}

  @Post()
  @Roles('CUSTOMER')
  createApplication(
    @CurrentAccount() account: PublicAccount,
    @Body() input: CreateHallOwnerApplicationDto,
  ) {
    return this.administration.createHallOwnerApplication(account.id, input);
  }

  @Get('me')
  @Roles('CUSTOMER', 'HALL_OWNER')
  getOwnApplication(@CurrentAccount() account: PublicAccount) {
    return this.administration.getOwnHallOwnerApplication(account.id);
  }
}

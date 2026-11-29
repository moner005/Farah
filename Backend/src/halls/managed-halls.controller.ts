import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentAccount } from '../auth/current-account.decorator';
import { PublicAccount } from '../auth/account.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  HallAvailabilityInputDto,
  HallInputDto,
  HallMonthQueryDto,
  HallServiceInputDto,
} from './hall.dto';
import { HallService } from './hall.service';

@Controller('owner/halls')
@UseGuards(AuthGuard, RolesGuard)
export class ManagedHallsController {
  constructor(private readonly halls: HallService) {}

  @Get()
  @Roles('HALL_OWNER', 'SITE_OWNER')
  list(@CurrentAccount() account: PublicAccount) {
    return this.halls.listManagedHalls(account);
  }

  @Post()
  @Roles('HALL_OWNER')
  create(
    @CurrentAccount() account: PublicAccount,
    @Body() input: HallInputDto,
  ) {
    return this.halls.createHall(account, input);
  }

  @Get(':id/availability')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  getAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAccount() account: PublicAccount,
    @Query() query: HallMonthQueryDto,
  ) {
    return this.halls.getManagedAvailability(id, account, query);
  }

  @Put(':id/availability/:date')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  setAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('date') date: string,
    @CurrentAccount() account: PublicAccount,
    @Body() input: HallAvailabilityInputDto,
  ) {
    return this.halls.setAvailability(id, date, account, input);
  }

  @Post(':id/services')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  createService(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAccount() account: PublicAccount,
    @Body() input: HallServiceInputDto,
  ) {
    return this.halls.createService(id, account, input);
  }

  @Patch(':id/services/:serviceId')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  updateService(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
    @CurrentAccount() account: PublicAccount,
    @Body() input: HallServiceInputDto,
  ) {
    return this.halls.updateService(id, serviceId, account, input);
  }

  @Get(':id')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  get(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAccount() account: PublicAccount,
  ) {
    return this.halls.getManagedHall(id, account);
  }

  @Patch(':id')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentAccount() account: PublicAccount,
    @Body() input: HallInputDto,
  ) {
    return this.halls.updateHall(id, account, input);
  }
}

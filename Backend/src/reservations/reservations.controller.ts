import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentAccount } from '../auth/current-account.decorator';
import { PublicAccount } from '../auth/account.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  ReservationCheckoutDto,
  ReservationMonthQueryDto,
  ReservationReportQueryDto,
  ReservationSelectionDto,
  SiteReservationQueryDto,
} from './reservation.dto';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
@UseGuards(AuthGuard, RolesGuard)
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post('quote')
  @HttpCode(HttpStatus.OK)
  @Roles('CUSTOMER')
  quote(@Body() input: ReservationSelectionDto) {
    return this.reservations.quote(input);
  }

  @Post('checkout')
  @HttpCode(HttpStatus.OK)
  @Roles('CUSTOMER')
  checkout(
    @CurrentAccount() account: PublicAccount,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() input: ReservationCheckoutDto,
  ) {
    return this.reservations.checkout(account, idempotencyKey, input);
  }

  @Get()
  @Roles('CUSTOMER')
  listMine(@CurrentAccount() account: PublicAccount) {
    return this.reservations.listCustomerReservations(account.id);
  }

  @Get(':id')
  @Roles('CUSTOMER')
  getMine(
    @CurrentAccount() account: PublicAccount,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reservations.getCustomerReservation(account.id, id);
  }
}

@Controller('owner/halls')
@UseGuards(AuthGuard, RolesGuard)
export class ManagedReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get(':id/reservations')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  list(
    @Param('id', ParseUUIDPipe) hallId: string,
    @CurrentAccount() account: PublicAccount,
    @Query() query: ReservationMonthQueryDto,
  ) {
    return this.reservations.listManagedHallReservations(hallId, account, query);
  }

  @Get(':id/reports')
  @Roles('HALL_OWNER', 'SITE_OWNER')
  report(
    @Param('id', ParseUUIDPipe) hallId: string,
    @CurrentAccount() account: PublicAccount,
    @Query() query: ReservationReportQueryDto,
  ) {
    return this.reservations.managedHallReport(hallId, account, query.month);
  }
}

@Controller('site/reservations')
@UseGuards(AuthGuard, RolesGuard)
export class SiteReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  @Roles('SITE_OWNER')
  list(@Query() query: SiteReservationQueryDto) {
    return this.reservations.listSiteReservations(query);
  }
}

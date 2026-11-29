import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { HallModule } from '../halls/hall.module';
import {
  ManagedReservationsController,
  ReservationsController,
  SiteReservationsController,
} from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [AuthModule, DatabaseModule, HallModule],
  controllers: [
    ReservationsController,
    ManagedReservationsController,
    SiteReservationsController,
  ],
  providers: [ReservationsService],
})
export class ReservationsModule {}

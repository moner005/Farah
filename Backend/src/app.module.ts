import { Module } from '@nestjs/common';
import { AdministrationModule } from './administration/administration.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { HallModule } from './halls/hall.module';
import { ReservationsModule } from './reservations/reservations.module';

@Module({
  imports: [AuthModule, AdministrationModule, HallModule, ReservationsModule],
  controllers: [HealthController],
})
export class AppModule {}

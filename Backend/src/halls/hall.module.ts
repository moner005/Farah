import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { HallLockService } from './hall-lock.service';
import { HallService } from './hall.service';
import { ManagedHallsController } from './managed-halls.controller';
import { PublicHallsController } from './public-halls.controller';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [PublicHallsController, ManagedHallsController],
  providers: [HallLockService, HallService],
  exports: [HallLockService, HallService],
})
export class HallModule {}

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { AdministrationService } from './administration.service';
import { HallOwnerController } from './hall-owner.controller';
import { SiteOwnerController } from './site-owner.controller';

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [HallOwnerController, SiteOwnerController],
  providers: [AdministrationService],
})
export class AdministrationModule {}

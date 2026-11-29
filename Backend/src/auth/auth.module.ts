import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '../database/database.module';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt-token.service';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [DatabaseModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthGuard, AuthService, JwtTokenService, RolesGuard],
  exports: [AuthGuard, RolesGuard, AuthService, JwtTokenService],
})
export class AuthModule {}

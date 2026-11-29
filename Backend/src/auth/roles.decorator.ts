import { SetMetadata } from '@nestjs/common';
import { PublicAccount } from './account.dto';

export const REQUIRED_ROLES = 'farah:required-roles';

export const Roles = (...roles: PublicAccount['role'][]) =>
  SetMetadata(REQUIRED_ROLES, roles);

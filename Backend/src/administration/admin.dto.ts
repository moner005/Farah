import { Transform } from 'class-transformer';
import {
  IsIn,
  MinLength,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export const APPLICATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export const ACCOUNT_ROLES = ['CUSTOMER', 'HALL_OWNER', 'SITE_OWNER'] as const;
export const ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;

export class CreateHallOwnerApplicationDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 100)
  hallName!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 200)
  location!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 30)
  contactPhone!: string;
}

export class ReviewHallOwnerApplicationDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  reason?: string;
}

export class ListHallOwnerApplicationsDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(APPLICATION_STATUSES)
  status?: (typeof APPLICATION_STATUSES)[number];
}

export class ListAccountsDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ACCOUNT_ROLES)
  role?: (typeof ACCOUNT_ROLES)[number];

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ACCOUNT_STATUSES)
  status?: (typeof ACCOUNT_STATUSES)[number];
}

export class UpdateAccountDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 100)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 30)
  phone?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(ACCOUNT_STATUSES)
  status?: (typeof ACCOUNT_STATUSES)[number];
}

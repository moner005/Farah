import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

const DATE_PATTERN = /^(?!0000-)\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const MONTH_PATTERN = /^(?!0000-)[0-9]{4}-(0[1-9]|1[0-2])$/;

export class ReservationSelectionDto {
  @IsUUID()
  hallId!: string;

  @Matches(DATE_PATTERN)
  eventDate!: string;

  @Matches(TIME_PATTERN)
  eventTime!: string;

  @IsArray()
  @ArrayMaxSize(15)
  @ArrayUnique((id: unknown) =>
    typeof id === 'string' ? id.toLowerCase() : id,
  )
  @IsUUID(undefined, { each: true })
  serviceIds!: string[];
}

export class ReservationCheckoutDto extends ReservationSelectionDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  quoteVersion!: string;

  @IsIn(['SUCCEEDED', 'FAILED', 'CANCELLED'])
  outcome!: 'SUCCEEDED' | 'FAILED' | 'CANCELLED';

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  customerName?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  customerPhone?: string;
}

export class ReservationMonthQueryDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Matches(MONTH_PATTERN)
  month?: string;
}

export class ReservationReportQueryDto {
  @Matches(MONTH_PATTERN)
  month!: string;
}

export class SiteReservationQueryDto extends ReservationMonthQueryDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  hallId?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  ownerId?: string;
}

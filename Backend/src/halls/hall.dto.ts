import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export const HALL_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export const MEAL_PERIODS = ['NONE', 'LUNCH', 'DINNER'] as const;
export const HALL_SERVICE_TYPES = [
  'PHOTOGRAPHY',
  'DECOR',
  'LUNCH',
  'DINNER',
  'OTHER',
] as const;

const EVENT_TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export class HallEventTimeDto {
  @Matches(EVENT_TIME_PATTERN)
  time!: string;

  @IsIn(MEAL_PERIODS)
  mealPeriod!: (typeof MEAL_PERIODS)[number];
}

export class HallInputDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  description?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  location?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  capacity?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(100_000_000)
  basePrice?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(5)
  @MaxLength(30)
  contactPhone?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(20)
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }, { each: true })
  photoUrls?: string[];

  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(1440)
  @ArrayUnique(
    (eventTime: HallEventTimeDto | null | undefined) => eventTime?.time,
  )
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => HallEventTimeDto)
  eventTimes?: HallEventTimeDto[];

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(HALL_STATUSES)
  status?: (typeof HALL_STATUSES)[number];
}

export class HallSearchQueryDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(200)
  q?: string;
}

export class HallMonthQueryDto {
  @Matches(/^(?!0000-)\d{4}-(0[1-9]|1[0-2])$/)
  month!: string;
}

export class HallAvailabilityInputDto {
  @IsBoolean()
  available!: boolean;
}

export class HallServiceInputDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(HALL_SERVICE_TYPES)
  type?: (typeof HALL_SERVICE_TYPES)[number];

  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(100_000_000)
  price?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  active?: boolean;
}

import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { HallMonthQueryDto, HallSearchQueryDto } from './hall.dto';
import { HallService } from './hall.service';

@Controller('halls')
export class PublicHallsController {
  constructor(private readonly halls: HallService) {}

  @Get()
  list(@Query() query: HallSearchQueryDto) {
    return this.halls.listPublicHalls(query);
  }

  @Get(':id/availability')
  getAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: HallMonthQueryDto,
  ) {
    return this.halls.getPublicAvailability(id, query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.halls.getPublicHall(id);
  }
}

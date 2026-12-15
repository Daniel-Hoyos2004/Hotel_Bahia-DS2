import { Controller, Get, Query } from '@nestjs/common';
import { AvailabilityService } from './availability.service.js';
import { AvailabilityQueryDto } from './dto/availability-query.dto.js';
import { CalendarQueryDto } from './dto/calendar-query.dto.js';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly service: AvailabilityService) {}

  @Get()
  findAvailable(@Query() query: AvailabilityQueryDto) {
    return this.service.findAvailableRooms(query);
  }

  @Get('calendar')
  calendar(@Query() query: CalendarQueryDto) {
    return this.service.getMonthlyCalendar(query.month);
  }
}
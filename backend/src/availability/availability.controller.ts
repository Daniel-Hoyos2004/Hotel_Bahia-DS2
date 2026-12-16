import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.RECEPTIONIST, UserRole.ADMIN)
  calendar(@Query() query: CalendarQueryDto) {
    return this.service.getMonthlyCalendar(query.month);
  }
}
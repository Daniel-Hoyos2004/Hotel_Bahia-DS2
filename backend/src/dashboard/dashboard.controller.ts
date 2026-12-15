import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';
import { DashboardDateDto } from './dto/dashboard-date.dto.js';
import { DashboardYearDto } from './dto/dashboard-year.dto.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get('occupancy')
  occupancy(@Query() query: DashboardDateDto) {
    return this.service.getOccupancy(query.date);
  }

  @Get('revenue')
  revenue(@Query() query: DashboardYearDto) {
    return this.service.getRevenue(query.year);
  }

  @Get('reservations-by-status')
  reservationsByStatus() {
    return this.service.getReservationsByStatus();
  }
}

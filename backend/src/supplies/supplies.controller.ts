import { Body, Controller, Get, Param, ParseIntPipe, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';
import { UpdateRoomSupplyDto } from './dto/update-room-supply.dto.js';
import { SuppliesService } from './supplies.service.js';

@Controller('supplies')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.RECEPTIONIST, UserRole.ADMIN)
export class SuppliesController {
  constructor(private readonly service: SuppliesService) {}

  @Get('rooms/:roomId')
  findByRoom(@Param('roomId', ParseIntPipe) roomId: number) {
    return this.service.findByRoom(roomId);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRoomSupplyDto) {
    return this.service.updateQuantity(id, dto.quantity);
  }

  @Get('alerts')
  findAlerts() {
    return this.service.findAlerts();
  }
}

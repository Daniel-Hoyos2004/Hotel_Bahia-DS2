import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';
import { ChangeRoomDto } from './dto/change-room.dto.js';
import { CreateConsumptionDto } from './dto/create-consumption.dto.js';
import { ReceptionService } from './reception.service.js';

@Controller('reception')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.RECEPTIONIST, UserRole.ADMIN)
export class ReceptionController {
  constructor(private readonly service: ReceptionService) {}

  @Post('reservations/:id/check-in')
  checkIn(@Param('id', ParseIntPipe) id: number) {
    return this.service.checkIn(id);
  }

  @Post('reservations/:id/check-out')
  checkOut(@Param('id', ParseIntPipe) id: number) {
    return this.service.checkOut(id);
  }

  @Post('reservations/:id/change-room')
  changeRoom(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ChangeRoomDto,
  ) {
    return this.service.changeRoom(id, dto.newRoomId);
  }

  @Get('reservations/:id/account')
  getAccount(@Param('id', ParseIntPipe) id: number) {
    return this.service.getAccount(id);
  }

  @Get('reservations/:id/account.pdf')
  @Header('Content-Type', 'application/pdf')
  async getAccountPdf(
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ): Promise<void> {
    const pdf = await this.service.createAccountPdf(id);
    response.setHeader('Content-Disposition', 'inline; filename="account.pdf"');
    response.send(pdf);
  }

  @Post('reservations/:id/consumptions')
  addConsumption(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateConsumptionDto,
  ) {
    return this.service.addConsumption(id, dto.supplyItemId, dto.quantity);
  }
}

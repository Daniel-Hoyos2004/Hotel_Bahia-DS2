import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UserRole } from '../users/user-role.enum.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ListReservationsQueryDto } from './dto/list-reservations-query.dto.js';
import { ReservationsService } from './reservations.service.js';
import { AuthenticatedUser } from '../auth/jwt-auth.guard.js';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly service: ReservationsService) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.RECEPTIONIST, UserRole.ADMIN)
  findAll(@Query() query: ListReservationsQueryDto) {
    return this.service.findAll(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST)
  findMine(@Req() request: Request & { user: AuthenticatedUser }) {
    return this.service.findMine(request.user.id);
  }

  @Get('code/:code')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST, UserRole.RECEPTIONIST, UserRole.ADMIN)
  findByCode(
    @Param('code') code: string,
    @Req() request?: Request & { user: AuthenticatedUser },
  ) {
    return request?.user.role === UserRole.GUEST
      ? this.service.findByCodeForGuest(code, request.user.id)
      : this.service.findByCode(code);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST, UserRole.RECEPTIONIST, UserRole.ADMIN)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request?: Request & { user: AuthenticatedUser },
  ) {
    return request?.user.role === UserRole.GUEST
      ? this.service.findOneForGuest(id, request.user.id)
      : this.service.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST)
  create(
    @Body() dto: CreateReservationDto,
    @Req() request?: Request & { user: AuthenticatedUser },
  ) {
    return request
      ? this.service.create(dto, new Date(), request.user.id)
      : this.service.create(dto);
  }

  @Patch(':id/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST, UserRole.RECEPTIONIST, UserRole.ADMIN)
  confirm(
    @Param('id', ParseIntPipe) id: number,
    @Req() request?: Request & { user: AuthenticatedUser },
  ) {
    return request
      ? this.service.confirm(
          id,
          request.user.role === UserRole.GUEST ? request.user.id : null,
        )
      : this.service.confirm(id);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.GUEST, UserRole.RECEPTIONIST, UserRole.ADMIN)
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() request?: Request & { user: AuthenticatedUser },
  ) {
    return request
      ? this.service.cancel(
          id,
          new Date(),
          request.user.role === UserRole.GUEST ? request.user.id : null,
        )
      : this.service.cancel(id);
  }
}
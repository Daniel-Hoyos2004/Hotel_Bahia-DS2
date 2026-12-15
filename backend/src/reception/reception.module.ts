import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Reservation } from '../reservations/reservation.entity.js';
import { Room } from '../rooms/room.entity.js';
import { RoomSupply } from '../supplies/room-supply.entity.js';
import { ReservationCharge } from './reservation-charge.entity.js';
import { ReceptionController } from './reception.controller.js';
import { ReceptionService } from './reception.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reservation, Room, RoomSupply, ReservationCharge]),
    AuthModule,
  ],
  controllers: [ReceptionController],
  providers: [ReceptionService],
  exports: [ReceptionService],
})
export class ReceptionModule {}

import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  In,
  LessThan,
  LessThanOrEqual,
  MoreThan,
  Not,
  Repository,
  type FindOptionsWhere,
} from 'typeorm';
import { isValidMonth, listMonthDays } from '../reservations/dates.js';
import { BLOCKING_STATUSES } from '../reservations/reservation-status.enum.js';
import { Reservation } from '../reservations/reservation.entity.js';
import { assertValidStay } from '../reservations/stay-validation.js';
import { RoomStatus } from '../rooms/room-status.enum.js';
import { Room } from '../rooms/room.entity.js';
import type { CalendarRoom, MonthlyCalendar } from './availability.types.js';
import { AvailabilityQueryDto } from './dto/availability-query.dto.js';

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
  ) {}

  // Habitaciones libres para [checkIn, checkOut): la noche de salida no cuenta.
  // Es una consulta orientativa: quien decide al reservar es la restricción de la base de datos.
  async findAvailableRooms(
    criteria: AvailabilityQueryDto,
    now: Date = new Date(),
  ): Promise<Room[]> {
    assertValidStay(criteria.checkIn, criteria.checkOut, now);

    // TypeORM 1.x rechaza valores undefined en where: solo agregamos filtros presentes
    const where: FindOptionsWhere<Room> = { status: Not(RoomStatus.MAINTENANCE) };
    if (criteria.roomTypeId !== undefined) {
      where.roomTypeId = criteria.roomTypeId;
    }
    const rooms = await this.roomRepository.find({
      where,
      relations: { roomType: true },
      order: { number: 'ASC' },
    });

    // Reservas activas que se cruzan con el rango pedido
    const overlapping = await this.reservationRepository.find({
      where: {
        status: In(BLOCKING_STATUSES),
        checkIn: LessThan(criteria.checkOut),
        checkOut: MoreThan(criteria.checkIn),
      },
    });
    const takenRoomIds = new Set(overlapping.map((reservation) => reservation.roomId));

    return rooms.filter(
      (room) =>
        !takenRoomIds.has(room.id) &&
        (criteria.guests === undefined || room.roomType.capacity >= criteria.guests),
    );
  }

  // Calendario mensual de ocupación para recepción: matriz habitación x día
  async getMonthlyCalendar(month: string): Promise<MonthlyCalendar> {
    if (!isValidMonth(month)) {
      throw new BadRequestException('El mes debe tener formato AAAA-MM');
    }
    const days = listMonthDays(month);
    const firstDay = days[0];
    const lastDay = days[days.length - 1];

    const [rooms, reservations] = await Promise.all([
      this.roomRepository.find({ relations: { roomType: true }, order: { number: 'ASC' } }),
      this.reservationRepository.find({
        where: {
          status: In(BLOCKING_STATUSES),
          checkIn: LessThanOrEqual(lastDay),
          checkOut: MoreThan(firstDay),
        },
      }),
    ]);

    const byRoom = new Map<number, Reservation[]>();
    for (const reservation of reservations) {
      const list = byRoom.get(reservation.roomId) ?? [];
      list.push(reservation);
      byRoom.set(reservation.roomId, list);
    }

    const calendarRooms: CalendarRoom[] = rooms.map((room) => {
      const list = byRoom.get(room.id) ?? [];
      const occupancy = days.map((day) => {
        // Una noche está ocupada si checkIn <= día < checkOut
        const found = list.find((item) => item.checkIn <= day && day < item.checkOut);
        return found
          ? {
              reservationId: found.id,
              code: found.code,
              status: found.status,
              guestName: found.guestName,
            }
          : null;
      });
      return {
        roomId: room.id,
        number: room.number,
        floor: room.floor,
        roomType: room.roomType.name,
        roomStatus: room.status,
        occupancy,
      };
    });

    const summary = days.map((date, index) => ({
      date,
      occupiedRooms: calendarRooms.filter((room) => room.occupancy[index] !== null).length,
      totalRooms: calendarRooms.length,
    }));

    return { month, days, rooms: calendarRooms, summary };
  }
}
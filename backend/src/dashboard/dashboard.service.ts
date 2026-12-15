import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from '../reservations/reservation.entity.js';
import { ReservationStatus } from '../reservations/reservation-status.enum.js';
import { ReservationCharge } from '../reception/reservation-charge.entity.js';
import { Room } from '../rooms/room.entity.js';
import { RoomStatus } from '../rooms/room-status.enum.js';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    @InjectRepository(ReservationCharge)
    private readonly charges: Repository<ReservationCharge>,
  ) {}

  private todayInColombia(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  async getOccupancy(date = this.todayInColombia()): Promise<{
    date: string;
    occupiedRooms: number;
    totalRooms: number;
    occupancyPercent: number;
  }> {
    const totalRooms = await this.rooms.count();
    const occupiedByStatus = await this.rooms.count({
      where: { status: RoomStatus.OCCUPIED },
    });
    const occupiedByReservation = await this.reservations
      .createQueryBuilder('reservation')
      .select('COUNT(DISTINCT reservation.roomId)', 'count')
      .where('reservation.status IN (:...statuses)', {
        statuses: [ReservationStatus.CONFIRMED, ReservationStatus.IN_PROGRESS],
      })
      .andWhere('reservation.checkIn <= CAST(:date AS date)', { date })
      .andWhere('reservation.checkOut > CAST(:date AS date)', { date })
      .getRawOne<{ count: string }>();
    const occupiedRooms = Math.max(
      occupiedByStatus,
      Number(occupiedByReservation?.count ?? 0),
    );
    return {
      date,
      occupiedRooms,
      totalRooms,
      occupancyPercent:
        totalRooms === 0 ? 0 : Math.round((occupiedRooms / totalRooms) * 10000) / 100,
    };
  }

  async getRevenue(year: number): Promise<{
    year: number;
    months: Array<{ month: string; revenue: number }>;
  }> {
    const months = Array.from({ length: 12 }, (_, index) => ({
      month: `${year}-${String(index + 1).padStart(2, '0')}`,
      revenue: 0,
    }));

    const lodging = await this.reservations
      .createQueryBuilder('reservation')
      .select("to_char(reservation.checkOut, 'YYYY-MM')", 'month')
      .addSelect('SUM(reservation.totalAmount + reservation.cancellationFee)', 'revenue')
      .where('reservation.status = :status', { status: ReservationStatus.COMPLETED })
      .andWhere("CAST(to_char(reservation.checkOut, 'YYYY') AS int) = :year", { year })
      .groupBy("to_char(reservation.checkOut, 'YYYY-MM')")
      .getRawMany<{ month: string; revenue: string }>();

    for (const row of lodging) {
      const month = months.find((item) => item.month === row.month);
      if (month) month.revenue += Number(row.revenue ?? 0);
    }

    const consumptions = await this.charges
      .createQueryBuilder('charge')
      .select("to_char(charge.createdAt, 'YYYY-MM')", 'month')
      .addSelect('SUM(charge.amount)', 'revenue')
      .where("CAST(to_char(charge.createdAt, 'YYYY') AS int) = :year", { year })
      .groupBy("to_char(charge.createdAt, 'YYYY-MM')")
      .getRawMany<{ month: string; revenue: string }>();

    for (const row of consumptions) {
      const month = months.find((item) => item.month === row.month);
      if (month) month.revenue += Number(row.revenue ?? 0);
    }

    return { year, months };
  }

  async getReservationsByStatus(): Promise<Array<{ status: ReservationStatus; count: number }>> {
    const rows = await this.reservations
      .createQueryBuilder('reservation')
      .select('reservation.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('reservation.status')
      .getRawMany<{ status: ReservationStatus; count: string }>();
    const counts = new Map(rows.map((row) => [row.status, Number(row.count)]));
    return Object.values(ReservationStatus).map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }));
  }
}

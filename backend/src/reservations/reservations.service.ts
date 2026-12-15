import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { Repository, type FindOptionsWhere } from 'typeorm';
import {
  PG_DEADLOCK_DETECTED,
  PG_EXCLUSION_VIOLATION,
  getPgErrorCode,
} from '../common/pg-error.js';
import { RoomStatus } from '../rooms/room-status.enum.js';
import { Room } from '../rooms/room.entity.js';
import { isFreeCancellation } from './dates.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { ListReservationsQueryDto } from './dto/list-reservations-query.dto.js';
import { calculateTotal, nightRate } from './pricing.js';
import { ReservationStatus } from './reservation-status.enum.js';
import { Reservation } from './reservation.entity.js';
import { Season } from './season.entity.js';
import { assertValidStay } from './stay-validation.js';

const RELATIONS = { room: { roomType: true } } as const;
const CANCELLABLE: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
];

// Código único legible, por ejemplo HB-3F9A1C07D2
function generateCode(): string {
  return `HB-${randomBytes(5).toString('hex').toUpperCase()}`;
}

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly repository: Repository<Reservation>,
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(Season)
    private readonly seasonRepository: Repository<Season>,
  ) {}

  findAll(query: ListReservationsQueryDto = {}): Promise<Reservation[]> {
    // TypeORM 1.x rechaza valores undefined en where: solo agregamos filtros presentes
    const where: FindOptionsWhere<Reservation> = {};
    if (query.status !== undefined) {
      where.status = query.status;
    }
    return this.repository.find({ where, relations: RELATIONS, order: { id: 'DESC' } });
  }

  async findOne(id: number): Promise<Reservation> {
    const reservation = await this.repository.findOne({ where: { id }, relations: RELATIONS });
    if (!reservation) {
      throw new NotFoundException(`No existe la reserva ${id}`);
    }
    return reservation;
  }

  findMine(userId: number): Promise<Reservation[]> {
    return this.repository.find({
      where: { userId },
      relations: RELATIONS,
      order: { id: 'DESC' },
    });
  }

  async findOneForGuest(id: number, userId: number): Promise<Reservation> {
    const reservation = await this.findOne(id);
    if (reservation.userId !== userId) throw new ForbiddenException();
    return reservation;
  }

  async findByCodeForGuest(code: string, userId: number): Promise<Reservation> {
    const reservation = await this.findByCode(code);
    if (reservation.userId !== userId) throw new ForbiddenException();
    return reservation;
  }

  async findByCode(code: string): Promise<Reservation> {
    const reservation = await this.repository.findOne({
      where: { code: code.toUpperCase() },
      relations: RELATIONS,
    });
    if (!reservation) {
      throw new NotFoundException(`No existe la reserva con código ${code}`);
    }
    return reservation;
  }

  async create(
    dto: CreateReservationDto,
    now: Date = new Date(),
    userId: number | null = null,
  ): Promise<Reservation> {
    assertValidStay(dto.checkIn, dto.checkOut, now);

    const room = await this.roomRepository.findOne({
      where: { id: dto.roomId },
      relations: { roomType: true },
    });
    if (!room) {
      throw new NotFoundException(`No existe la habitación ${dto.roomId}`);
    }
    if (room.status === RoomStatus.MAINTENANCE) {
      throw new ConflictException('La habitación está en mantenimiento y no se puede reservar');
    }
    if (dto.guests > room.roomType.capacity) {
      throw new BadRequestException(
        `La habitación admite máximo ${room.roomType.capacity} huéspedes`,
      );
    }

    const seasons = await this.seasonRepository.find();
    const totalAmount = calculateTotal(dto.checkIn, dto.checkOut, room.roomType.baseRate, seasons);

    try {
      const saved = await this.repository.save(
        this.repository.create({
          code: generateCode(),
          roomId: room.id,
          checkIn: dto.checkIn,
          checkOut: dto.checkOut,
          guests: dto.guests,
          status: ReservationStatus.PENDING,
          totalAmount,
          guestName: dto.guestName,
          guestEmail: dto.guestEmail,
          userId,
        }),
      );
      return await this.findOne(saved.id);
    } catch (error) {
      // La base de datos es quien decide: si otra reserva se cruza, rechaza el INSERT
      const code = getPgErrorCode(error);
      if (code === PG_EXCLUSION_VIOLATION || code === PG_DEADLOCK_DETECTED) {
        throw new ConflictException('La habitación ya está reservada en esas fechas');
      }
      throw error;
    }
  }

  async confirm(id: number, userId: number | null = null): Promise<Reservation> {
    const reservation = await this.findOne(id);
    if (userId !== null && reservation.userId !== userId) {
      throw new ForbiddenException();
    }
    if (reservation.status !== ReservationStatus.PENDING) {
      throw new ConflictException('Solo se puede confirmar una reserva pendiente');
    }
    await this.repository.update({ id }, { status: ReservationStatus.CONFIRMED });
    return this.findOne(id);
  }

  async cancel(
    id: number,
    now: Date = new Date(),
    userId: number | null = null,
  ): Promise<Reservation> {
    const reservation = await this.findOne(id);
    if (userId !== null && reservation.userId !== userId) {
      throw new ForbiddenException();
    }
    if (!CANCELLABLE.includes(reservation.status)) {
      throw new ConflictException('Solo se pueden cancelar reservas pendientes o confirmadas');
    }

    // Sin cargo hasta 48 h antes; después, se cobra la primera noche
    let fee = 0;
    if (!isFreeCancellation(reservation.checkIn, now)) {
      const seasons = await this.seasonRepository.find();
      fee = nightRate(reservation.checkIn, reservation.room.roomType.baseRate, seasons);
    }

    await this.repository.update(
      { id },
      { status: ReservationStatus.CANCELLED, cancellationFee: fee, cancelledAt: now },
    );
    return this.findOne(id);
  }
}
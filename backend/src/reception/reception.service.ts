import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import PDFDocument from 'pdfkit';
import { Reservation } from '../reservations/reservation.entity.js';
import { ReservationStatus } from '../reservations/reservation-status.enum.js';
import { Room } from '../rooms/room.entity.js';
import { RoomStatus } from '../rooms/room-status.enum.js';
import { RoomSupply } from '../supplies/room-supply.entity.js';
import { SupplyCategory } from '../supplies/supply-category.enum.js';
import { ReservationCharge } from './reservation-charge.entity.js';
import { PG_EXCLUSION_VIOLATION, getPgErrorCode } from '../common/pg-error.js';

export type Account = {
  reservationId: number;
  code: string;
  guestName: string;
  nights: number;
  lodgingTotal: number;
  charges: Array<{
    id: number;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    createdAt: Date;
  }>;
  chargesTotal: number;
  grandTotal: number;
};

@Injectable()
export class ReceptionService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Reservation)
    private readonly reservations: Repository<Reservation>,
    @InjectRepository(Room)
    private readonly rooms: Repository<Room>,
    @InjectRepository(RoomSupply)
    private readonly roomSupplies: Repository<RoomSupply>,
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

  private nights(checkIn: string, checkOut: string): number {
    const start = Date.parse(`${checkIn}T00:00:00Z`);
    const end = Date.parse(`${checkOut}T00:00:00Z`);
    return Math.round((end - start) / 86_400_000);
  }

  private async findReservation(id: number): Promise<Reservation> {
    const reservation = await this.reservations.findOne({
      where: { id },
      relations: { room: { roomType: true } },
    });
    if (!reservation) throw new NotFoundException(`No existe la reserva ${id}`);
    return reservation;
  }

  async checkIn(id: number): Promise<Reservation> {
    return this.dataSource.transaction(async (manager) => {
      const reservationRepository = manager.getRepository(Reservation);
      const roomRepository = manager.getRepository(Room);
      const reservation = await reservationRepository.findOne({
        where: { id },
        relations: { room: true },
      });
      if (!reservation) throw new NotFoundException(`No existe la reserva ${id}`);
      if (reservation.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Solo se puede hacer check-in de reservas confirmadas');
      }

      const today = this.todayInColombia();
      if (today < reservation.checkIn || today >= reservation.checkOut) {
        throw new ConflictException('El check-in solo puede hacerse dentro de las fechas de la reserva');
      }

      const room = await roomRepository.findOne({ where: { id: reservation.roomId } });
      if (!room) throw new NotFoundException(`No existe la habitación ${reservation.roomId}`);
      if (room.status !== RoomStatus.AVAILABLE) {
        throw new ConflictException('La habitación no está disponible');
      }

      await reservationRepository.update(
        { id },
        { status: ReservationStatus.IN_PROGRESS },
      );
      await roomRepository.update({ id: room.id }, { status: RoomStatus.OCCUPIED });
      return reservationRepository.findOneOrFail({
        where: { id },
        relations: { room: { roomType: true } },
      });
    });
  }

  async checkOut(id: number): Promise<{ reservation: Reservation; account: Account }> {
    return this.dataSource.transaction(async (manager) => {
      const reservationRepository = manager.getRepository(Reservation);
      const roomRepository = manager.getRepository(Room);
      const reservation = await reservationRepository.findOne({
        where: { id },
        relations: { room: { roomType: true } },
      });
      if (!reservation) throw new NotFoundException(`No existe la reserva ${id}`);
      if (reservation.status !== ReservationStatus.IN_PROGRESS) {
        throw new ConflictException('Solo se puede hacer check-out de reservas en progreso');
      }

      await reservationRepository.update(
        { id },
        { status: ReservationStatus.COMPLETED },
      );
      await roomRepository.update(
        { id: reservation.roomId },
        { status: RoomStatus.CLEANING },
      );
      const completed = await reservationRepository.findOneOrFail({
        where: { id },
        relations: { room: { roomType: true } },
      });
      return { reservation: completed, account: await this.buildAccount(manager, id) };
    });
  }

  async changeRoom(id: number, newRoomId: number): Promise<Reservation> {
    return this.dataSource.transaction(async (manager) => {
      const reservationRepository = manager.getRepository(Reservation);
      const roomRepository = manager.getRepository(Room);
      const reservation = await reservationRepository.findOne({
        where: { id },
        relations: { room: { roomType: true } },
      });
      if (!reservation) throw new NotFoundException(`No existe la reserva ${id}`);
      if (
        reservation.status !== ReservationStatus.CONFIRMED &&
        reservation.status !== ReservationStatus.IN_PROGRESS
      ) {
        throw new ConflictException('Solo se puede cambiar la habitación de reservas confirmadas o en progreso');
      }

      const newRoom = await roomRepository.findOne({
        where: { id: newRoomId },
        relations: { roomType: true },
      });
      if (!newRoom) throw new NotFoundException(`No existe la habitación ${newRoomId}`);
      if (newRoom.status !== RoomStatus.AVAILABLE) {
        throw new ConflictException('La nueva habitación no está disponible');
      }
      if (newRoom.roomType.capacity < reservation.guests) {
        throw new BadRequestException('La nueva habitación no tiene capacidad suficiente');
      }

      const overlap = await reservationRepository
        .createQueryBuilder('reservation')
        .where('reservation.roomId = :roomId', { roomId: newRoomId })
        .andWhere('reservation.id <> :reservationId', { reservationId: id })
        .andWhere('reservation.status IN (:...statuses)', {
          statuses: [
            ReservationStatus.PENDING,
            ReservationStatus.CONFIRMED,
            ReservationStatus.IN_PROGRESS,
          ],
        })
        .andWhere(
          `daterange(reservation.checkIn, reservation.checkOut, '[)') &&
           daterange(CAST(:checkIn AS date), CAST(:checkOut AS date), '[)')`,
          { checkIn: reservation.checkIn, checkOut: reservation.checkOut },
        )
        .getOne();
      if (overlap) throw new ConflictException('La nueva habitación está reservada en esas fechas');

      try {
        await reservationRepository.update({ id }, { roomId: newRoomId });
      } catch (error) {
        if (getPgErrorCode(error) === PG_EXCLUSION_VIOLATION) {
          throw new ConflictException('La nueva habitación está reservada en esas fechas');
        }
        throw error;
      }

      if (reservation.status === ReservationStatus.IN_PROGRESS) {
        await roomRepository.update({ id: reservation.roomId }, { status: RoomStatus.CLEANING });
        await roomRepository.update({ id: newRoomId }, { status: RoomStatus.OCCUPIED });
      }

      return reservationRepository.findOneOrFail({
        where: { id },
        relations: { room: { roomType: true } },
      });
    });
  }

  async getAccount(id: number): Promise<Account> {
    return this.dataSource.transaction(async (manager) =>
      this.buildAccount(manager, id),
    );
  }

  private async buildAccount(manager: EntityManager, id: number): Promise<Account> {
    const reservationRepository = manager.getRepository(Reservation);
    const chargeRepository = manager.getRepository(ReservationCharge);
    const reservation = await reservationRepository.findOne({
      where: { id },
    });
    if (!reservation) throw new NotFoundException(`No existe la reserva ${id}`);

    const chargeEntities = await chargeRepository.find({
      where: { reservationId: id },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const charges = chargeEntities.map((charge: ReservationCharge) => ({
      id: charge.id,
      description: charge.description,
      quantity: charge.quantity,
      unitPrice: charge.unitPrice,
      amount: charge.amount,
      createdAt: charge.createdAt,
    }));
    const chargesTotal = charges.reduce((total, charge) => total + charge.amount, 0);
    return {
      reservationId: reservation.id,
      code: reservation.code,
      guestName: reservation.guestName,
      nights: this.nights(reservation.checkIn, reservation.checkOut),
      lodgingTotal: reservation.totalAmount,
      charges,
      chargesTotal,
      grandTotal: reservation.totalAmount + chargesTotal,
    };
  }

  async addConsumption(
    reservationId: number,
    supplyItemId: number,
    quantity: number,
  ): Promise<ReservationCharge> {
    return this.dataSource.transaction(async (manager) => {
      const reservationRepository = manager.getRepository(Reservation);
      const roomSupplyRepository = manager.getRepository(RoomSupply);
      const chargeRepository = manager.getRepository(ReservationCharge);

      const reservation = await reservationRepository.findOne({
        where: { id: reservationId },
      });
      if (!reservation) throw new NotFoundException(`No existe la reserva ${reservationId}`);
      if (reservation.status !== ReservationStatus.IN_PROGRESS) {
        throw new ConflictException('Solo se pueden registrar consumos en reservas en progreso');
      }

      const supply = await roomSupplyRepository.findOne({
        where: {
          roomId: reservation.roomId,
          supplyItemId,
        },
        relations: { supplyItem: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!supply) throw new NotFoundException('El elemento no existe en el minibar de la habitación');
      if (supply.supplyItem.category !== SupplyCategory.MINIBAR) {
        throw new BadRequestException('El elemento no pertenece al minibar');
      }
      if (supply.quantity < quantity) {
        throw new ConflictException('No hay existencias suficientes');
      }

      supply.quantity -= quantity;
      await roomSupplyRepository.save(supply);
      return chargeRepository.save(
        chargeRepository.create({
          reservationId,
          description: supply.supplyItem.name,
          quantity,
          unitPrice: supply.supplyItem.unitPrice ?? 0,
          amount: quantity * (supply.supplyItem.unitPrice ?? 0),
        }),
      );
    });
  }

  async createAccountPdf(id: number): Promise<Buffer> {
    const account = await this.getAccount(id);
    const document = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    const done = new Promise<Buffer>((resolve) => {
      document.on('end', () => resolve(Buffer.concat(chunks)));
    });
    document.fontSize(18).text('Hotel Bahia - Cuenta de huesped');
    document.moveDown();
    document.fontSize(12).text(`Reserva: ${account.code}`);
    document.text(`Huesped: ${account.guestName}`);
    document.text(`Noches: ${account.nights}`);
    document.moveDown();
    document.text(`Hospedaje: ${account.lodgingTotal} COP`);
    for (const charge of account.charges) {
      document.text(
        `${charge.description} x${charge.quantity}: ${charge.amount} COP`,
      );
    }
    document.moveDown();
    document.text(`Consumos: ${account.chargesTotal} COP`);
    document.text(`Total: ${account.grandTotal} COP`);
    document.end();
    return done;
  }
}

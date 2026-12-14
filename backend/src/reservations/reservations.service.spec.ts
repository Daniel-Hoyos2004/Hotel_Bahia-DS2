import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoomStatus } from '../rooms/room-status.enum.js';
import { Room } from '../rooms/room.entity.js';
import { ReservationStatus } from './reservation-status.enum.js';
import { Reservation } from './reservation.entity.js';
import { ReservationsService } from './reservations.service.js';
import { Season } from './season.entity.js';

const NOW = new Date('2026-12-14T12:00:00-05:00');
const dto = {
  roomId: 1,
  checkIn: '2027-02-10',
  checkOut: '2027-02-12',
  guests: 2,
  guestName: 'Ana Pérez',
  guestEmail: 'ana@example.com',
};
const room = {
  id: 1,
  status: RoomStatus.AVAILABLE,
  roomType: { capacity: 2, baseRate: 100000 },
};

describe('ReservationsService', () => {
  let service: ReservationsService;
  const reservations = {
    create: vi.fn(),
    save: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
    update: vi.fn(),
  };
  const rooms = { findOne: vi.fn() };
  const seasons = { find: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        ReservationsService,
        { provide: getRepositoryToken(Reservation), useValue: reservations },
        { provide: getRepositoryToken(Room), useValue: rooms },
        { provide: getRepositoryToken(Season), useValue: seasons },
      ],
    }).compile();
    service = module.get(ReservationsService);
    seasons.find.mockResolvedValue([]);
  });

  describe('create', () => {
    it('rechaza fechas con formato inválido', async () => {
      await expect(service.create({ ...dto, checkIn: '2027-02-31' }, NOW)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza una salida que no es posterior a la entrada', async () => {
      await expect(service.create({ ...dto, checkOut: '2027-02-10' }, NOW)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza una entrada en el pasado', async () => {
      await expect(service.create({ ...dto, checkIn: '2026-12-13' }, NOW)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('lanza NotFoundException si la habitación no existe', async () => {
      rooms.findOne.mockResolvedValue(null);
      await expect(service.create(dto, NOW)).rejects.toThrow(NotFoundException);
    });

    it('rechaza habitaciones en mantenimiento', async () => {
      rooms.findOne.mockResolvedValue({ ...room, status: RoomStatus.MAINTENANCE });
      await expect(service.create(dto, NOW)).rejects.toThrow(ConflictException);
    });

    it('rechaza más huéspedes que la capacidad', async () => {
      rooms.findOne.mockResolvedValue(room);
      await expect(service.create({ ...dto, guests: 3 }, NOW)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('crea la reserva pendiente con total y código', async () => {
      rooms.findOne.mockResolvedValue(room);
      reservations.create.mockImplementation((value: object) => value);
      reservations.save.mockImplementation((value: object) =>
        Promise.resolve({ ...value, id: 7 }),
      );
      reservations.findOne.mockResolvedValue({ id: 7 });

      await service.create(dto, NOW);

      expect(reservations.create).toHaveBeenCalledWith(
        expect.objectContaining({
          roomId: 1,
          status: ReservationStatus.PENDING,
          totalAmount: 200000,
          code: expect.stringMatching(/^HB-[0-9A-F]{10}$/),
        }),
      );
    });

    it('traduce el cruce de fechas de la base de datos en ConflictException', async () => {
      rooms.findOne.mockResolvedValue(room);
      reservations.create.mockReturnValue({});
      reservations.save.mockRejectedValue({ driverError: { code: '23P01' } });
      await expect(service.create(dto, NOW)).rejects.toThrow(ConflictException);
    });

    it('relanza los errores inesperados', async () => {
      rooms.findOne.mockResolvedValue(room);
      reservations.create.mockReturnValue({});
      reservations.save.mockRejectedValue(new Error('fallo de red'));
      await expect(service.create(dto, NOW)).rejects.toThrow('fallo de red');
    });
  });

  describe('confirm', () => {
    it('pasa una reserva pendiente a confirmada', async () => {
      reservations.findOne.mockResolvedValue({ id: 3, status: ReservationStatus.PENDING });
      await service.confirm(3);
      expect(reservations.update).toHaveBeenCalledWith(
        { id: 3 },
        { status: ReservationStatus.CONFIRMED },
      );
    });

    it('rechaza confirmar una reserva que no está pendiente', async () => {
      reservations.findOne.mockResolvedValue({ id: 3, status: ReservationStatus.CONFIRMED });
      await expect(service.confirm(3)).rejects.toThrow(ConflictException);
    });
  });

  describe('cancel', () => {
    const confirmed = {
      id: 3,
      status: ReservationStatus.CONFIRMED,
      checkIn: '2026-12-20',
      room: { roomType: { baseRate: 100000 } },
    };

    it('cancela sin cargo con más de 48 h de anticipación', async () => {
      reservations.findOne.mockResolvedValue(confirmed);
      await service.cancel(3, NOW);
      expect(reservations.update).toHaveBeenCalledWith(
        { id: 3 },
        expect.objectContaining({ status: ReservationStatus.CANCELLED, cancellationFee: 0 }),
      );
      expect(seasons.find).not.toHaveBeenCalled();
    });

    it('cobra la primera noche (con recargo de temporada) si es tarde', async () => {
      reservations.findOne.mockResolvedValue(confirmed);
      seasons.find.mockResolvedValue([
        { startDate: '2026-12-15', endDate: '2027-01-15', surchargePercent: 20 },
      ]);
      await service.cancel(3, new Date('2026-12-19T10:00:00-05:00'));
      expect(reservations.update).toHaveBeenCalledWith(
        { id: 3 },
        expect.objectContaining({ cancellationFee: 120000 }),
      );
    });

    it('rechaza cancelar una reserva ya cancelada', async () => {
      reservations.findOne.mockResolvedValue({ ...confirmed, status: ReservationStatus.CANCELLED });
      await expect(service.cancel(3, NOW)).rejects.toThrow(ConflictException);
    });
  });

  describe('consultas', () => {
    it('findOne lanza NotFoundException si no existe', async () => {
      reservations.findOne.mockResolvedValue(null);
      await expect(service.findOne(9)).rejects.toThrow(NotFoundException);
    });

    it('findByCode busca en mayúsculas y lanza NotFoundException si no existe', async () => {
      reservations.findOne.mockResolvedValue(null);
      await expect(service.findByCode('hb-abc')).rejects.toThrow(NotFoundException);
      expect(reservations.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { code: 'HB-ABC' } }),
      );
    });

    it('findByCode devuelve la reserva encontrada', async () => {
      reservations.findOne.mockResolvedValue({ id: 1, code: 'HB-ABC' });
      await expect(service.findByCode('HB-ABC')).resolves.toMatchObject({ id: 1 });
    });

    it('findAll filtra por estado solo si se envía', async () => {
      reservations.find.mockResolvedValue([]);
      await service.findAll({ status: ReservationStatus.CONFIRMED });
      await service.findAll({});
      expect(reservations.find).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ where: { status: ReservationStatus.CONFIRMED } }),
      );
      expect(reservations.find).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ where: {} }),
      );
    });
  });
});
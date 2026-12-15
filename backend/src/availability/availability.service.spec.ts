import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReservationStatus } from '../reservations/reservation-status.enum.js';
import { Reservation } from '../reservations/reservation.entity.js';
import { RoomStatus } from '../rooms/room-status.enum.js';
import { Room } from '../rooms/room.entity.js';
import { AvailabilityService } from './availability.service.js';

const NOW = new Date('2026-12-14T12:00:00-05:00');
const criteria = { checkIn: '2027-02-10', checkOut: '2027-02-12' };

const roomOne = {
  id: 1,
  number: '101',
  floor: 1,
  status: RoomStatus.AVAILABLE,
  roomTypeId: 1,
  roomType: { name: 'Estándar', capacity: 2 },
};
const roomTwo = {
  id: 2,
  number: '102',
  floor: 1,
  status: RoomStatus.AVAILABLE,
  roomTypeId: 1,
  roomType: { name: 'Estándar', capacity: 2 },
};
const suite = {
  id: 3,
  number: '301',
  floor: 3,
  status: RoomStatus.AVAILABLE,
  roomTypeId: 3,
  roomType: { name: 'Suite', capacity: 4 },
};

describe('AvailabilityService', () => {
  let service: AvailabilityService;
  const rooms = { find: vi.fn() };
  const reservations = { find: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AvailabilityService,
        { provide: getRepositoryToken(Room), useValue: rooms },
        { provide: getRepositoryToken(Reservation), useValue: reservations },
      ],
    }).compile();
    service = module.get(AvailabilityService);
  });

  describe('findAvailableRooms', () => {
    it('rechaza fechas inválidas', async () => {
      await expect(
        service.findAvailableRooms({ checkIn: '2027-02-31', checkOut: '2027-03-02' }, NOW),
      ).rejects.toThrow(BadRequestException);
    });

    it('excluye las habitaciones con una reserva activa que se cruza', async () => {
      rooms.find.mockResolvedValue([roomOne, roomTwo]);
      reservations.find.mockResolvedValue([{ roomId: 1 }]);
      const result = await service.findAvailableRooms(criteria, NOW);
      expect(result.map((room) => room.id)).toEqual([2]);
    });

    it('devuelve todas las habitaciones si no hay reservas que se crucen', async () => {
      rooms.find.mockResolvedValue([roomOne, roomTwo]);
      reservations.find.mockResolvedValue([]);
      const result = await service.findAvailableRooms(criteria, NOW);
      expect(result).toHaveLength(2);
    });

    it('filtra por capacidad cuando se indican huéspedes', async () => {
      rooms.find.mockResolvedValue([roomOne, suite]);
      reservations.find.mockResolvedValue([]);
      const result = await service.findAvailableRooms({ ...criteria, guests: 3 }, NOW);
      expect(result.map((room) => room.id)).toEqual([3]);
    });

    it('no filtra por tipo si no se pide, y sí lo hace si se pide', async () => {
      rooms.find.mockResolvedValue([]);
      reservations.find.mockResolvedValue([]);

      await service.findAvailableRooms(criteria, NOW);
      expect(rooms.find.mock.calls[0][0].where).not.toHaveProperty('roomTypeId');

      await service.findAvailableRooms({ ...criteria, roomTypeId: 3 }, NOW);
      expect(rooms.find.mock.calls[1][0].where).toHaveProperty('roomTypeId', 3);
    });
  });

  describe('getMonthlyCalendar', () => {
    it('rechaza un mes con formato inválido', async () => {
      await expect(service.getMonthlyCalendar('2027-13')).rejects.toThrow(BadRequestException);
    });

    it('marca los días ocupados y resume la ocupación diaria', async () => {
      rooms.find.mockResolvedValue([roomOne, roomTwo]);
      reservations.find.mockResolvedValue([
        {
          id: 9,
          code: 'HB-AAAAAAAAAA',
          status: ReservationStatus.CONFIRMED,
          guestName: 'Ana',
          roomId: 1,
          checkIn: '2027-02-26',
          checkOut: '2027-03-02',
        },
      ]);

      const calendar = await service.getMonthlyCalendar('2027-02');

      expect(calendar.days).toHaveLength(28);
      const first = calendar.rooms[0];
      const second = calendar.rooms[1];
      expect(first.occupancy[24]).toBeNull(); // 25 de febrero: libre
      expect(first.occupancy[25]).toMatchObject({ reservationId: 9, guestName: 'Ana' }); // 26
      expect(first.occupancy[27]).not.toBeNull(); // 28: sigue ocupada
      expect(second.occupancy.every((cell) => cell === null)).toBe(true);
      expect(calendar.summary[24]).toEqual({
        date: '2027-02-25',
        occupiedRooms: 0,
        totalRooms: 2,
      });
      expect(calendar.summary[25]).toEqual({
        date: '2027-02-26',
        occupiedRooms: 1,
        totalRooms: 2,
      });
    });
  });
});
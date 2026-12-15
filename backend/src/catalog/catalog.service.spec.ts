import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AvailabilityService } from '../availability/availability.service.js';
import { Season } from '../reservations/season.entity.js';
import { RoomType } from '../room-types/room-type.entity.js';
import { CatalogService } from './catalog.service.js';

const NOW = new Date('2026-12-14T12:00:00-05:00');
const types = [
  { id: 1, name: 'Estándar', capacity: 2, baseRate: 180000 },
  { id: 2, name: 'Superior', capacity: 4, baseRate: 280000 },
  { id: 3, name: 'Suite', capacity: 4, baseRate: 450000 },
];

describe('CatalogService', () => {
  let service: CatalogService;
  const roomTypes = { find: vi.fn() };
  const seasons = { find: vi.fn() };
  const availability = { findAvailableRooms: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CatalogService,
        { provide: getRepositoryToken(RoomType), useValue: roomTypes },
        { provide: getRepositoryToken(Season), useValue: seasons },
        { provide: AvailabilityService, useValue: availability },
      ],
    }).compile();
    service = module.get(CatalogService);
    roomTypes.find.mockResolvedValue(types);
    seasons.find.mockResolvedValue([]);
  });

  it('sin fechas devuelve el catálogo sin información de estadía', async () => {
    const result = await service.findRoomTypes({}, NOW);
    expect(result).toHaveLength(3);
    expect(result.every((item) => item.stay === null)).toBe(true);
    expect(availability.findAvailableRooms).not.toHaveBeenCalled();
  });

  it('filtra por huéspedes', async () => {
    const result = await service.findRoomTypes({ guests: 3 }, NOW);
    expect(result.map((item) => item.name)).toEqual(['Superior', 'Suite']);
  });

  it('filtra por tipo', async () => {
    const result = await service.findRoomTypes({ roomTypeId: 2 }, NOW);
    expect(result.map((item) => item.id)).toEqual([2]);
  });

  it('filtra por rango de precio', async () => {
    const result = await service.findRoomTypes({ minPrice: 200000, maxPrice: 300000 }, NOW);
    expect(result.map((item) => item.name)).toEqual(['Superior']);
  });

  it('rechaza checkIn sin checkOut y viceversa', async () => {
    await expect(service.findRoomTypes({ checkIn: '2027-02-10' }, NOW)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.findRoomTypes({ checkOut: '2027-02-12' }, NOW)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rechaza minPrice mayor que maxPrice', async () => {
    await expect(
      service.findRoomTypes({ minPrice: 500000, maxPrice: 100000 }, NOW),
    ).rejects.toThrow(BadRequestException);
  });

  it('con fechas muestra solo tipos con habitaciones libres, con total estimado', async () => {
    availability.findAvailableRooms.mockResolvedValue([
      { id: 1, roomTypeId: 1 },
      { id: 2, roomTypeId: 1 },
      { id: 3, roomTypeId: 3 },
    ]);

    const result = await service.findRoomTypes(
      { checkIn: '2027-02-10', checkOut: '2027-02-12' },
      NOW,
    );

    // El tipo Superior no tiene habitaciones libres y no aparece
    expect(result.map((item) => item.name)).toEqual(['Estándar', 'Suite']);
    expect(result[0].stay).toEqual({ nights: 2, availableRooms: 2, estimatedTotal: 360000 });
    expect(result[1].stay).toEqual({ nights: 2, availableRooms: 1, estimatedTotal: 900000 });
  });
});
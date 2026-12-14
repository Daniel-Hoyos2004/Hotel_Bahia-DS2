import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoomStatus } from './room-status.enum.js';
import { Room } from './room.entity.js';
import { RoomsService } from './rooms.service.js';

describe('RoomsService', () => {
  let service: RoomsService;
  const repository = {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [RoomsService, { provide: getRepositoryToken(Room), useValue: repository }],
    }).compile();
    service = module.get(RoomsService);
  });

  it('findOne lanza NotFoundException si la habitación no existe', async () => {
    repository.findOne.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('findAll aplica los filtros recibidos', async () => {
    repository.find.mockResolvedValue([]);
    await service.findAll({ status: RoomStatus.MAINTENANCE, roomTypeId: 2 });
    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: RoomStatus.MAINTENANCE, roomTypeId: 2 } }),
    );
  });

  it('findAll sin filtros no envía condiciones con valores undefined', async () => {
    repository.find.mockResolvedValue([]);
    await service.findAll({});
    expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });

  it('create lanza ConflictException si el número ya existe', async () => {
    repository.create.mockReturnValue({});
    repository.save.mockRejectedValue({ driverError: { code: '23505' } });
    await expect(
      service.create({ number: '101', floor: 1, roomTypeId: 1 }),
    ).rejects.toThrow(ConflictException);
  });

  it('create lanza BadRequestException si el tipo no existe', async () => {
    repository.create.mockReturnValue({});
    repository.save.mockRejectedValue({ driverError: { code: '23503' } });
    await expect(
      service.create({ number: '999', floor: 9, roomTypeId: 77 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('update cambia el estado a mantenimiento', async () => {
    repository.findOneBy.mockResolvedValue({ id: 1, status: RoomStatus.AVAILABLE });
    repository.save.mockResolvedValue({});
    repository.findOne.mockResolvedValue({ id: 1, status: RoomStatus.MAINTENANCE });
    const result = await service.update(1, { status: RoomStatus.MAINTENANCE });
    expect(result.status).toBe(RoomStatus.MAINTENANCE);
  });

  it('update lanza NotFoundException si la habitación no existe', async () => {
    repository.findOneBy.mockResolvedValue(null);
    await expect(service.update(5, { floor: 2 })).rejects.toThrow(NotFoundException);
  });
});
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoomType } from './room-type.entity.js';
import { RoomTypesService } from './room-types.service.js';

describe('RoomTypesService', () => {
  let service: RoomTypesService;
  const repository = {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        RoomTypesService,
        { provide: getRepositoryToken(RoomType), useValue: repository },
      ],
    }).compile();
    service = module.get(RoomTypesService);
  });

  it('findOne lanza NotFoundException si el tipo no existe', async () => {
    repository.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  it('create guarda y devuelve el tipo de habitación', async () => {
    const dto = { name: 'Doble', capacity: 2, baseRate: 200000 };
    repository.create.mockReturnValue(dto);
    repository.save.mockResolvedValue({ id: 4, ...dto });
    await expect(service.create(dto)).resolves.toEqual({ id: 4, ...dto });
  });

  it('create lanza ConflictException si el nombre ya existe', async () => {
    repository.create.mockReturnValue({});
    repository.save.mockRejectedValue({ driverError: { code: '23505' } });
    await expect(
      service.create({ name: 'Suite', capacity: 2, baseRate: 1000 }),
    ).rejects.toThrow(ConflictException);
  });

  it('update modifica solo los campos enviados', async () => {
    const existing = { id: 1, name: 'Estándar', capacity: 2, baseRate: 180000 };
    repository.findOneBy.mockResolvedValue({ ...existing });
    repository.save.mockImplementation((value: unknown) => Promise.resolve(value));
    const result = await service.update(1, { baseRate: 190000 });
    expect(result).toMatchObject({ name: 'Estándar', baseRate: 190000 });
  });

  it('remove lanza ConflictException si el tipo tiene habitaciones', async () => {
    repository.findOneBy.mockResolvedValue({ id: 1 });
    repository.remove.mockRejectedValue({ driverError: { code: '23503' } });
    await expect(service.remove(1)).rejects.toThrow(ConflictException);
  });
});
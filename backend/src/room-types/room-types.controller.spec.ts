import { Test } from '@nestjs/testing';
import { RoomTypesController } from './room-types.controller.js';
import { RoomTypesService } from './room-types.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

describe('RoomTypesController', () => {
  let controller: RoomTypesController;
  const service = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [RoomTypesController],
      providers: [{ provide: RoomTypesService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(RoomTypesController);
  });

  it('findAll devuelve lo que entrega el servicio', async () => {
    service.findAll.mockResolvedValue([{ id: 1 }]);
    await expect(controller.findAll()).resolves.toEqual([{ id: 1 }]);
  });

  it('findOne pide el tipo por id', async () => {
    service.findOne.mockResolvedValue({ id: 2 });
    await expect(controller.findOne(2)).resolves.toEqual({ id: 2 });
    expect(service.findOne).toHaveBeenCalledWith(2);
  });

  it('create envía el DTO al servicio', async () => {
    const dto = { name: 'Doble', capacity: 2, baseRate: 200000 };
    service.create.mockResolvedValue({ id: 4, ...dto });
    await expect(controller.create(dto)).resolves.toMatchObject({ id: 4 });
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('update envía id y cambios al servicio', async () => {
    service.update.mockResolvedValue({ id: 1, baseRate: 190000 });
    await controller.update(1, { baseRate: 190000 });
    expect(service.update).toHaveBeenCalledWith(1, { baseRate: 190000 });
  });

  it('remove delega la eliminación en el servicio', async () => {
    service.remove.mockResolvedValue(undefined);
    await controller.remove(3);
    expect(service.remove).toHaveBeenCalledWith(3);
  });
});
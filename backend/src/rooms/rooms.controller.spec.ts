import { Test } from '@nestjs/testing';
import { RoomStatus } from './room-status.enum.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

describe('RoomsController', () => {
  let controller: RoomsController;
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
      controllers: [RoomsController],
      providers: [{ provide: RoomsService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(RoomsController);
  });

  it('findAll pasa los filtros al servicio', async () => {
    service.findAll.mockResolvedValue([]);
    const query = { status: RoomStatus.AVAILABLE, roomTypeId: 1 };
    await controller.findAll(query);
    expect(service.findAll).toHaveBeenCalledWith(query);
  });

  it('findOne pide la habitación por id', async () => {
    service.findOne.mockResolvedValue({ id: 5 });
    await expect(controller.findOne(5)).resolves.toEqual({ id: 5 });
  });

  it('create envía el DTO al servicio', async () => {
    const dto = { number: '401', floor: 4, roomTypeId: 1 };
    service.create.mockResolvedValue({ id: 16, ...dto });
    await expect(controller.create(dto)).resolves.toMatchObject({ number: '401' });
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('update envía id y cambios al servicio', async () => {
    service.update.mockResolvedValue({ id: 1 });
    await controller.update(1, { status: RoomStatus.MAINTENANCE });
    expect(service.update).toHaveBeenCalledWith(1, { status: RoomStatus.MAINTENANCE });
  });

  it('remove delega la eliminación en el servicio', async () => {
    service.remove.mockResolvedValue(undefined);
    await controller.remove(7);
    expect(service.remove).toHaveBeenCalledWith(7);
  });
});
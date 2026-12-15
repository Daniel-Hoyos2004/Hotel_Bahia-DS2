import { Test } from '@nestjs/testing';
import { ReservationStatus } from './reservation-status.enum.js';
import { ReservationsController } from './reservations.controller.js';
import { ReservationsService } from './reservations.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

describe('ReservationsController', () => {
  let controller: ReservationsController;
  const service = {
    findAll: vi.fn(),
    findByCode: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    confirm: vi.fn(),
    cancel: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [ReservationsController],
      providers: [{ provide: ReservationsService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(ReservationsController);
  });

  it('findAll pasa el filtro al servicio', async () => {
    service.findAll.mockResolvedValue([]);
    await controller.findAll({ status: ReservationStatus.CONFIRMED });
    expect(service.findAll).toHaveBeenCalledWith({ status: ReservationStatus.CONFIRMED });
  });

  it('findByCode busca por código', async () => {
    service.findByCode.mockResolvedValue({ id: 1 });
    await controller.findByCode('HB-ABC');
    expect(service.findByCode).toHaveBeenCalledWith('HB-ABC');
  });

  it('findOne busca por id', async () => {
    service.findOne.mockResolvedValue({ id: 2 });
    await expect(controller.findOne(2)).resolves.toEqual({ id: 2 });
  });

  it('create envía el DTO al servicio', async () => {
    const dto = {
      roomId: 1,
      checkIn: '2027-02-10',
      checkOut: '2027-02-12',
      guests: 2,
      guestName: 'Ana',
      guestEmail: 'ana@example.com',
    };
    service.create.mockResolvedValue({ id: 1 });
    await controller.create(dto);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('confirm y cancel delegan en el servicio', async () => {
    service.confirm.mockResolvedValue({});
    service.cancel.mockResolvedValue({});
    await controller.confirm(4);
    await controller.cancel(5);
    expect(service.confirm).toHaveBeenCalledWith(4);
    expect(service.cancel).toHaveBeenCalledWith(5);
  });
});
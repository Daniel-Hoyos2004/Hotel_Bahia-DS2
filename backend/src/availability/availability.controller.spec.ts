import { Test } from '@nestjs/testing';
import { AvailabilityController } from './availability.controller.js';
import { AvailabilityService } from './availability.service.js';

describe('AvailabilityController', () => {
  let controller: AvailabilityController;
  const service = { findAvailableRooms: vi.fn(), getMonthlyCalendar: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [AvailabilityController],
      providers: [{ provide: AvailabilityService, useValue: service }],
    }).compile();
    controller = module.get(AvailabilityController);
  });

  it('findAvailable pasa los criterios al servicio', async () => {
    const query = { checkIn: '2027-02-10', checkOut: '2027-02-12', guests: 2 };
    service.findAvailableRooms.mockResolvedValue([]);
    await controller.findAvailable(query);
    expect(service.findAvailableRooms).toHaveBeenCalledWith(query);
  });

  it('calendar pide el calendario del mes indicado', async () => {
    service.getMonthlyCalendar.mockResolvedValue({ month: '2027-02' });
    await expect(controller.calendar({ month: '2027-02' })).resolves.toEqual({ month: '2027-02' });
    expect(service.getMonthlyCalendar).toHaveBeenCalledWith('2027-02');
  });
});
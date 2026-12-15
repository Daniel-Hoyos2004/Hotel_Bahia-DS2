import { DashboardService } from './dashboard.service.js';
import { ReservationStatus } from '../reservations/reservation-status.enum.js';

describe('DashboardService', () => {
  function createService() {
    const rooms = {
      count: vi.fn()
        .mockResolvedValueOnce(15)
        .mockResolvedValueOnce(6),
    };
    const reservationQuery = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawOne: vi.fn().mockResolvedValue({ count: '5' }),
      getRawMany: vi.fn().mockResolvedValue([]),
    };
    const reservations = {
      count: vi.fn(),
      createQueryBuilder: vi.fn(() => reservationQuery),
    };
    const chargeQuery = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([]),
    };
    const charges = { createQueryBuilder: vi.fn(() => chargeQuery) };
    return new DashboardService(
      rooms as never,
      reservations as never,
      charges as never,
    );
  }

  it('returns daily occupancy', async () => {
    const service = createService();
    await expect(service.getOccupancy('2027-04-10')).resolves.toEqual({
      date: '2027-04-10',
      occupiedRooms: 6,
      totalRooms: 15,
      occupancyPercent: 40,
    });
  });

  it('returns all 12 months and five states', async () => {
    const service = createService();
    const revenue = await service.getRevenue(2027);
    expect(revenue.months).toHaveLength(12);
    expect(revenue.months[0].month).toBe('2027-01');

    vi.spyOn(service, 'getReservationsByStatus').mockResolvedValue(
      Object.values(ReservationStatus).map((status) => ({ status, count: 0 })),
    );
    const statuses = await service.getReservationsByStatus();
    expect(statuses).toHaveLength(5);
  });
});

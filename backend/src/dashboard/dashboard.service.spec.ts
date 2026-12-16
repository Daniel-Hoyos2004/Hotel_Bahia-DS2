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
    const statuses = await service.getReservationsByStatus();
    expect(statuses).toHaveLength(5);
  });

  it('sums lodging and consumption revenue for a month', async () => {
    const reservationQuery = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn()
        .mockResolvedValueOnce([{ month: '2027-03', revenue: '360000' }])
        .mockResolvedValueOnce([
          { status: ReservationStatus.COMPLETED, count: '3' },
          { status: ReservationStatus.PENDING, count: '2' },
        ]),
    };
    const chargeQuery = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([
        { month: '2027-03', revenue: '15000' },
      ]),
    };
    const service = new DashboardService(
      { count: vi.fn().mockResolvedValue(15) } as never,
      { createQueryBuilder: vi.fn(() => reservationQuery) } as never,
      { createQueryBuilder: vi.fn(() => chargeQuery) } as never,
    );

    await expect(service.getRevenue(2027)).resolves.toMatchObject({
      months: expect.arrayContaining([
        { month: '2027-03', revenue: 375000 },
      ]),
    });
    const statuses = await service.getReservationsByStatus();
    expect(statuses.find((item) => item.status === ReservationStatus.COMPLETED)?.count).toBe(3);
  });

  it('returns zero percent when no rooms exist', async () => {
    const reservationQuery = {
      select: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getRawOne: vi.fn().mockResolvedValue({ count: '0' }),
    };
    const service = new DashboardService(
      {
        count: vi.fn()
          .mockResolvedValueOnce(0)
          .mockResolvedValueOnce(0),
      } as never,
      { createQueryBuilder: vi.fn(() => reservationQuery) } as never,
      { createQueryBuilder: vi.fn() } as never,
    );

    await expect(service.getOccupancy('2027-04-10')).resolves.toMatchObject({
      occupiedRooms: 0,
      totalRooms: 0,
      occupancyPercent: 0,
    });
  });
});

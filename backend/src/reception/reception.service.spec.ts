import { ConflictException } from '@nestjs/common';
import { ReceptionService } from './reception.service.js';
import { ReservationStatus } from '../reservations/reservation-status.enum.js';
import { RoomStatus } from '../rooms/room-status.enum.js';

describe('ReceptionService', () => {
  function createCheckInService(status: ReservationStatus, roomStatus: RoomStatus) {
    const reservation = {
      id: 1,
      roomId: 101,
      checkIn: '2027-01-01',
      checkOut: '2027-01-05',
      status,
      room: { id: 101, status: roomStatus },
    };
    const reservationRepository = {
      findOne: vi.fn().mockResolvedValue(reservation),
      update: vi.fn().mockResolvedValue(undefined),
      findOneOrFail: vi.fn().mockResolvedValue({
        ...reservation,
        status: ReservationStatus.IN_PROGRESS,
      }),
    };
    const roomRepository = {
      findOne: vi.fn().mockResolvedValue({ id: 101, status: roomStatus }),
      update: vi.fn().mockResolvedValue(undefined),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        String(entity).includes('Reservation') ? reservationRepository : roomRepository,
      ),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      roomRepository as never,
      {} as never,
      {} as never,
    );
    return { service, reservationRepository, roomRepository };
  }

  it('rejects check-in for a reservation that is not confirmed', async () => {
    const { service } = createCheckInService(
      ReservationStatus.PENDING,
      RoomStatus.AVAILABLE,
    );

    await expect(service.checkIn(1)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects check-in when the room is occupied', async () => {
    const { service } = createCheckInService(
      ReservationStatus.CONFIRMED,
      RoomStatus.OCCUPIED,
    );

    await expect(service.checkIn(1)).rejects.toBeInstanceOf(ConflictException);
  });

  it('creates an account PDF with a PDF header', async () => {
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: object) => unknown) =>
        callback({}),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );
    vi.spyOn(service, 'getAccount').mockResolvedValue({
      reservationId: 1,
      code: 'HB-TEST',
      guestName: 'Ana',
      nights: 2,
      lodgingTotal: 360000,
      charges: [],
      chargesTotal: 0,
      grandTotal: 360000,
    });

    const pdf = await service.createAccountPdf(1);
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
  });

  it('checks in a confirmed reservation on an available room', async () => {
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const reservation = {
      id: 1,
      roomId: 101,
      checkIn: today,
      checkOut: tomorrow,
      status: ReservationStatus.CONFIRMED,
      room: { id: 101 },
    };
    const reservationRepository = {
      findOne: vi.fn().mockResolvedValue(reservation),
      update: vi.fn().mockResolvedValue(undefined),
      findOneOrFail: vi.fn().mockResolvedValue({
        ...reservation,
        status: ReservationStatus.IN_PROGRESS,
      }),
    };
    const roomRepository = {
      findOne: vi.fn().mockResolvedValue({ id: 101, status: RoomStatus.AVAILABLE }),
      update: vi.fn().mockResolvedValue(undefined),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        String(entity).includes('Reservation') ? reservationRepository : roomRepository,
      ),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      roomRepository as never,
      {} as never,
      {} as never,
    );

    await expect(service.checkIn(1)).resolves.toMatchObject({
      status: ReservationStatus.IN_PROGRESS,
    });
  });

  it('checks out an in-progress reservation and builds its account', async () => {
    const reservation = {
      id: 1,
      roomId: 101,
      code: 'HB-TEST',
      guestName: 'Ana',
      checkIn: '2027-01-01',
      checkOut: '2027-01-03',
      totalAmount: 360000,
      status: ReservationStatus.IN_PROGRESS,
      room: { id: 101, roomType: { baseRate: 180000 } },
    };
    const reservationRepository = {
      findOne: vi.fn().mockResolvedValue(reservation),
      update: vi.fn().mockResolvedValue(undefined),
      findOneOrFail: vi.fn().mockResolvedValue({
        ...reservation,
        status: ReservationStatus.COMPLETED,
      }),
    };
    const roomRepository = {
      update: vi.fn().mockResolvedValue(undefined),
    };
    const chargeRepository = {
      find: vi.fn().mockResolvedValue([]),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) => {
        const name = String(entity);
        if (name.includes('Charge')) return chargeRepository;
        if (name.includes('Room')) return roomRepository;
        return reservationRepository;
      }),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      roomRepository as never,
      {} as never,
      chargeRepository as never,
    );

    await expect(service.checkOut(1)).resolves.toMatchObject({
      reservation: { status: ReservationStatus.COMPLETED },
      account: { grandTotal: 360000, nights: 2 },
    });
  });

  it('rejects a minibar consumption without enough stock', async () => {
    const reservation = { id: 1, roomId: 101, status: ReservationStatus.IN_PROGRESS };
    const reservationRepository = { findOne: vi.fn().mockResolvedValue(reservation) };
    const roomSupplyRepository = {
      findOne: vi.fn().mockResolvedValue({
        quantity: 1,
        supplyItem: { name: 'Agua', category: 'MINIBAR', unitPrice: 5000 },
      }),
      save: vi.fn(),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        String(entity).includes('RoomSupply') ? roomSupplyRepository : reservationRepository,
      ),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      {} as never,
      roomSupplyRepository as never,
      {} as never,
    );

    await expect(service.addConsumption(1, 1, 2)).rejects.toHaveProperty(
      'status',
      409,
    );
  });

  it('rejects consumption for a reservation not in progress', async () => {
    const reservation = { id: 1, roomId: 101, status: ReservationStatus.CONFIRMED };
    const reservationRepository = { findOne: vi.fn().mockResolvedValue(reservation) };
    const manager = {
      getRepository: vi.fn(() => reservationRepository),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(service.addConsumption(1, 1, 1)).rejects.toHaveProperty(
      'status',
      409,
    );
  });

  it('changes a room for an in-progress reservation', async () => {
    const reservation = {
      id: 1,
      roomId: 101,
      guests: 2,
      checkIn: '2027-02-10',
      checkOut: '2027-02-12',
      status: ReservationStatus.IN_PROGRESS,
      room: { roomType: { capacity: 2 } },
    };
    const reservationRepository = {
      findOne: vi.fn().mockResolvedValue(reservation),
      update: vi.fn().mockResolvedValue(undefined),
      findOneOrFail: vi.fn().mockResolvedValue({ ...reservation, roomId: 102 }),
      createQueryBuilder: vi.fn(() => ({
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        getOne: vi.fn().mockResolvedValue(null),
      })),
    };
    const roomRepository = {
      findOne: vi.fn().mockResolvedValue({
        id: 102,
        status: RoomStatus.AVAILABLE,
        roomType: { capacity: 2 },
      }),
      update: vi.fn().mockResolvedValue(undefined),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        String(entity).includes('Reservation') ? reservationRepository : roomRepository,
      ),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      roomRepository as never,
      {} as never,
      {} as never,
    );

    await expect(service.changeRoom(1, 102)).resolves.toMatchObject({ roomId: 102 });
  });

  it('registers a minibar consumption and decreases stock', async () => {
    const reservation = { id: 1, roomId: 101, status: ReservationStatus.IN_PROGRESS };
    const reservationRepository = { findOne: vi.fn().mockResolvedValue(reservation) };
    const supply = {
      quantity: 5,
      supplyItem: { name: 'Agua', category: 'MINIBAR', unitPrice: 5000 },
    };
    const roomSupplyRepository = {
      findOne: vi.fn().mockResolvedValue(supply),
      save: vi.fn(async (value) => value),
    };
    const chargeRepository = {
      create: vi.fn((value) => ({ id: 7, createdAt: new Date(), ...value })),
      save: vi.fn(async (value) => value),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) => {
        const name = String(entity);
        if (name.includes('RoomSupply')) return roomSupplyRepository;
        if (name.includes('Charge')) return chargeRepository;
        return reservationRepository;
      }),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      {} as never,
      roomSupplyRepository as never,
      chargeRepository as never,
    );

    await expect(service.addConsumption(1, 1, 2)).resolves.toMatchObject({
      id: 7,
      amount: 10000,
      quantity: 2,
    });
  });

  it('builds an account with minibar charges', async () => {
    const reservation = {
      id: 1,
      code: 'HB-TEST',
      guestName: 'Ana',
      checkIn: '2027-02-10',
      checkOut: '2027-02-12',
      totalAmount: 360000,
    };
    const reservationRepository = { findOne: vi.fn().mockResolvedValue(reservation) };
    const chargeRepository = {
      find: vi.fn().mockResolvedValue([
        {
          id: 1,
          description: 'Agua',
          quantity: 2,
          unitPrice: 5000,
          amount: 10000,
          createdAt: new Date(),
        },
      ]),
    };
    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        String(entity).includes('Charge') ? chargeRepository : reservationRepository,
      ),
    };
    const dataSource = {
      transaction: vi.fn(async (callback: (transactionManager: typeof manager) => unknown) =>
        callback(manager),
      ),
    };
    const service = new ReceptionService(
      dataSource as never,
      reservationRepository as never,
      {} as never,
      {} as never,
      chargeRepository as never,
    );

    await expect(service.getAccount(1)).resolves.toMatchObject({
      nights: 2,
      chargesTotal: 10000,
      grandTotal: 370000,
    });
  });
});

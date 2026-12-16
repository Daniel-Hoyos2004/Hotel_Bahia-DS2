import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const TEST_EMAIL = 'availability-test@example.com';

interface RoomDto {
  id: number;
  number: string;
  roomTypeId: number;
}

interface CatalogItemDto {
  id: number;
  name: string;
  capacity: number;
  baseRate: number;
  stay: { nights: number; availableRooms: number; estimatedTotal: number } | null;
}

interface CalendarDto {
  days: string[];
  rooms: Array<{ number: string; occupancy: Array<{ code: string } | null> }>;
}

// Fecha a N días de hoy, para que la prueba no caduque con el tiempo
function daysFromToday(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

describe('Disponibilidad y catálogo (RF-01, RF-02)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let baseUrl: string;
  let room: RoomDto;
  let guestToken: string;
  let adminToken: string;

  const cleanup = () =>
    dataSource.query('DELETE FROM reservations WHERE guest_email = $1', [TEST_EMAIL]);

  const reserve = (checkIn: string, checkOut: string) =>
    request(baseUrl).post('/reservations').set('Authorization', `Bearer ${guestToken}`).send({
      roomId: room.id,
      checkIn,
      checkOut,
      guests: 2,
      guestName: 'Prueba Disponibilidad',
      guestEmail: TEST_EMAIL,
    });

  const availableRoomIds = async (checkIn: string, checkOut: string) => {
    const response = await request(baseUrl).get('/availability').query({ checkIn, checkOut });
    return (response.body as RoomDto[]).map((item) => item.id);
  };

  // Cuántas habitaciones libres del tipo de la habitación de prueba muestra el catálogo
  const catalogAvailable = async (checkIn: string, checkOut: string) => {
    const response = await request(baseUrl)
      .get('/catalog/room-types')
      .query({ checkIn, checkOut, guests: 2 });
    const items = response.body as CatalogItemDto[];
    return items.find((item) => item.id === room.roomTypeId)?.stay?.availableRooms ?? 0;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
    dataSource = app.get(DataSource);

    const guestLogin = await request(baseUrl).post('/auth/login').send({
      email: process.env.SEED_GUEST_EMAIL,
      password: process.env.SEED_GUEST_PASSWORD,
    });
    guestToken = guestLogin.body.accessToken;
    const adminLogin = await request(baseUrl).post('/auth/login').send({
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
    });
    adminToken = adminLogin.body.accessToken;

    const response = await request(baseUrl)
      .get('/rooms')
      .set('Authorization', `Bearer ${adminToken}`);
    const found = (response.body as RoomDto[]).find((item) => item.number === '101');
    if (!found) {
      throw new Error('Falta la habitación 101 de la semilla');
    }
    room = found;
  });

  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('una habitación reservada no aparece libre si las fechas se cruzan, pero sí en las contiguas', async () => {
    const checkIn = daysFromToday(300);
    const checkOut = daysFromToday(303);
    expect((await reserve(checkIn, checkOut)).status).toBe(201);

    expect(await availableRoomIds(checkIn, checkOut)).not.toContain(room.id);
    expect(await availableRoomIds(daysFromToday(301), daysFromToday(302))).not.toContain(room.id);
    // La reserva sale el día 303: ese mismo día la habitación vuelve a estar libre
    expect(await availableRoomIds(checkOut, daysFromToday(305))).toContain(room.id);
    // Y la noche anterior a la entrada también está libre
    expect(await availableRoomIds(daysFromToday(298), checkIn)).toContain(room.id);
  });

  it('el catálogo con fechas descuenta la habitación reservada', async () => {
    const checkIn = daysFromToday(310);
    const checkOut = daysFromToday(312);

    const before = await catalogAvailable(checkIn, checkOut);
    expect((await reserve(checkIn, checkOut)).status).toBe(201);
    const after = await catalogAvailable(checkIn, checkOut);

    expect(before).toBeGreaterThan(0);
    expect(after).toBe(before - 1);
  });

  it('el catálogo filtra por huéspedes y por precio', async () => {
    const forThree = await request(baseUrl).get('/catalog/room-types').query({ guests: 3 });
    const bigTypes = forThree.body as CatalogItemDto[];
    expect(bigTypes.length).toBeGreaterThan(0);
    expect(bigTypes.every((item) => item.capacity >= 3)).toBe(true);

    const cheap = await request(baseUrl).get('/catalog/room-types').query({ maxPrice: 200000 });
    const cheapTypes = cheap.body as CatalogItemDto[];
    expect(cheapTypes.length).toBeGreaterThan(0);
    expect(cheapTypes.every((item) => item.baseRate <= 200000)).toBe(true);

    const invalid = await request(baseUrl)
      .get('/catalog/room-types')
      .query({ minPrice: 500000, maxPrice: 100000 });
    expect(invalid.status).toBe(400);
  });

  it('una habitación en mantenimiento no aparece disponible', async () => {
    const checkIn = daysFromToday(330);
    const checkOut = daysFromToday(332);
    expect(await availableRoomIds(checkIn, checkOut)).toContain(room.id);

    await request(baseUrl)
      .patch(`/rooms/${room.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'MAINTENANCE' });
    try {
      expect(await availableRoomIds(checkIn, checkOut)).not.toContain(room.id);
    } finally {
      await request(baseUrl)
        .patch(`/rooms/${room.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'AVAILABLE' });
    }
  });

  it('el calendario mensual muestra la reserva en los días ocupados', async () => {
    const checkIn = daysFromToday(320);
    const checkOut = daysFromToday(322);
    const created = await reserve(checkIn, checkOut);
    expect(created.status).toBe(201);
    const code = (created.body as { code: string }).code;

    const response = await request(baseUrl)
      .get('/availability/calendar')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ month: checkIn.slice(0, 7) });
    expect(response.status).toBe(200);

    const calendar = response.body as CalendarDto;
    const row = calendar.rooms.find((item) => item.number === '101');
    const index = calendar.days.indexOf(checkIn);
    expect(row?.occupancy[index]?.code).toBe(code);
  });

  it('rechaza consultas con datos inválidos', async () => {
    const badMonth = await request(baseUrl)
      .get('/availability/calendar')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ month: '2027-13' });
    expect(badMonth.status).toBe(400);

    const badDates = await request(baseUrl)
      .get('/availability')
      .query({ checkIn: daysFromToday(10), checkOut: daysFromToday(8) });
    expect(badDates.status).toBe(400);
  });
});
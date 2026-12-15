import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const TEST_EMAIL = 'concurrency-test@example.com';

// Fecha a N días de hoy, para que la prueba no caduque con el tiempo
function daysFromToday(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

describe('Reservas: concurrencia (RF-09)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let baseUrl: string;
  let roomId: number;
  let guestToken: string;
  let adminToken: string;

  const cleanup = () =>
    dataSource.query('DELETE FROM reservations WHERE guest_email = $1', [TEST_EMAIL]);

  const reserve = (checkIn: string, checkOut: string) =>
    request(baseUrl).post('/reservations').set('Authorization', `Bearer ${guestToken}`).send({
      roomId,
      checkIn,
      checkOut,
      guests: 2,
      guestName: 'Prueba Concurrencia',
      guestEmail: TEST_EMAIL,
    });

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
    const rooms = response.body as Array<{ id: number; number: string }>;
    const room = rooms.find((item) => item.number === '101');
    if (!room) {
      throw new Error('Falta la habitación 101 de la semilla');
    }
    roomId = room.id;
  });

  beforeEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('dos reservas simultáneas de la misma habitación y fechas: solo una se crea', async () => {
    const checkIn = daysFromToday(200);
    const checkOut = daysFromToday(202);

    const responses = await Promise.all([reserve(checkIn, checkOut), reserve(checkIn, checkOut)]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const rows = await dataSource.query(
      'SELECT count(*)::int AS total FROM reservations WHERE guest_email = $1',
      [TEST_EMAIL],
    );
    expect(rows[0].total).toBe(1);
  });

  it('diez reservas simultáneas: exactamente una se crea y nueve se rechazan', async () => {
    const checkIn = daysFromToday(210);
    const checkOut = daysFromToday(213);

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => reserve(checkIn, checkOut)),
    );

    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(9);
  }, 15000);

  it('una reserva que empieza el día de salida de otra no choca', async () => {
    const first = await reserve(daysFromToday(220), daysFromToday(222));
    const second = await reserve(daysFromToday(222), daysFromToday(224));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
  });
});
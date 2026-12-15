import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET)', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', database: 'up' });
  });

  it('/version (GET)', async () => {
    await request(app.getHttpServer())
      .get('/version')
      .expect(200)
      .expect({ version: 'dev', commit: 'dev' });
  });

  it('/metrics (GET)', async () => {
    await request(app.getHttpServer())
      .get('/metrics')
      .expect(200)
      .expect('Content-Type', /text\/plain/)
      .expect((response) => {
        expect(response.text).toContain('# TYPE http_requests_total counter');
        expect(response.text).toContain('# TYPE http_request_duration_seconds histogram');
      });
  });

  it('/auth/register and /auth/me', async () => {
    const email = `guest-${Date.now()}@example.com`;
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Usuario Prueba', email, password: 'secret-123' })
      .expect(201);

    expect(registered.body.user.role).toBe('GUEST');

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${registered.body.accessToken}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.email).toBe(email);
      });
  });

  it('/auth/login returns a token', async () => {
    const email = `login-${Date.now()}@example.com`;
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Login Prueba', email, password: 'secret-123' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: 'secret-123' })
      .expect(200)
      .expect((response) => {
        expect(response.body.accessToken).toBeTruthy();
      });
  });

  it('/auth/me returns 401 without a token', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('protected endpoints return 401 without a token', async () => {
    await request(app.getHttpServer()).get('/rooms').expect(401);
  });

  it('protected endpoints return 403 for an insufficient role', async () => {
    const email = `guest-role-${Date.now()}@example.com`;
    const registered = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Guest Role', email, password: 'secret-123' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/room-types')
      .set('Authorization', `Bearer ${registered.body.accessToken}`)
      .send({ name: 'Suite', description: 'Suite', capacity: 2, baseRate: 100000 })
      .expect(403);
  });

  it('guest ownership separates reservations and mine endpoint', async () => {
    const firstEmail = `owner-${Date.now()}@example.com`;
    const secondEmail = `other-${Date.now()}@example.com`;
    const first = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Owner', email: firstEmail, password: 'secret-123' })
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Other', email: secondEmail, password: 'secret-123' })
      .expect(201);

    const admin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: process.env.SEED_ADMIN_EMAIL,
        password: process.env.SEED_ADMIN_PASSWORD,
      })
      .expect(200);
    const rooms = await request(app.getHttpServer())
      .get('/rooms')
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .expect(200);

    const checkIn = new Date(Date.now() + 500 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const checkOut = new Date(Date.now() + 502 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const created = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${first.body.accessToken}`)
      .send({
        roomId: rooms.body[0].id,
        checkIn,
        checkOut,
        guests: 1,
        guestName: 'Owner',
        guestEmail: firstEmail,
      })
      .expect(201);

    const mine = await request(app.getHttpServer())
      .get('/reservations/mine')
      .set('Authorization', `Bearer ${first.body.accessToken}`)
      .expect(200);
    expect(mine.body.some((item: { id: number }) => item.id === created.body.id)).toBe(true);

    await request(app.getHttpServer())
      .get(`/reservations/${created.body.id}`)
      .set('Authorization', `Bearer ${second.body.accessToken}`)
      .expect(403);
  });

  it('receptionist can read supplies and trigger a low-stock alert', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: process.env.SEED_RECEPTIONIST_EMAIL,
        password: process.env.SEED_RECEPTIONIST_PASSWORD,
      })
      .expect(200);

    const supplies = await request(app.getHttpServer())
      .get('/supplies/rooms/1')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(supplies.body.length).toBeGreaterThan(0);

    const original = supplies.body[0];
    await request(app.getHttpServer())
      .patch(`/supplies/${original.id}`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({ quantity: 0 })
      .expect(200);

    const alerts = await request(app.getHttpServer())
      .get('/supplies/alerts')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(alerts.body.some((item: { id: number }) => item.id === original.id)).toBe(true);

    await request(app.getHttpServer())
      .patch(`/supplies/${original.id}`)
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({ quantity: original.quantity })
      .expect(200);
  });

  it('guest cannot access supplies', async () => {
    const guest = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Supply Guest',
        email: `supply-guest-${Date.now()}@example.com`,
        password: 'secret-123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get('/supplies/alerts')
      .set('Authorization', `Bearer ${guest.body.accessToken}`)
      .expect(403);
  });

  it('completes the reception flow with account PDF', async () => {
    const guestEmail = `reception-${Date.now()}@example.com`;
    const guest = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Reception Guest', email: guestEmail, password: 'secret-123' })
      .expect(201);
    const receptionist = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: process.env.SEED_RECEPTIONIST_EMAIL,
        password: process.env.SEED_RECEPTIONIST_PASSWORD,
      })
      .expect(200);

    const rooms = await request(app.getHttpServer())
      .get('/rooms')
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(200);
    const room = rooms.body.find((item: { status: string }) => item.status === 'AVAILABLE');
    expect(room).toBeTruthy();

    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
    const reservation = await request(app.getHttpServer())
      .post('/reservations')
      .set('Authorization', `Bearer ${guest.body.accessToken}`)
      .send({
        roomId: room.id,
        checkIn: today,
        checkOut: tomorrow,
        guests: 1,
        guestName: 'Reception Guest',
        guestEmail,
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/reservations/${reservation.body.id}/confirm`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .post(`/reception/reservations/${reservation.body.id}/check-in`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(201);

    const supplies = await request(app.getHttpServer())
      .get(`/supplies/rooms/${room.id}`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(200);
    const minibar = supplies.body.find(
      (item: { category: string; quantity: number }) =>
        item.category === 'MINIBAR' && item.quantity > 0,
    );
    expect(minibar).toBeTruthy();

    await request(app.getHttpServer())
      .post(`/reception/reservations/${reservation.body.id}/consumptions`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .send({ supplyItemId: minibar.supplyItemId, quantity: 1 })
      .expect(201);

    const account = await request(app.getHttpServer())
      .get(`/reception/reservations/${reservation.body.id}/account`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(200);
    expect(account.body.chargesTotal).toBeGreaterThanOrEqual(minibar.unitPrice);

    await request(app.getHttpServer())
      .get(`/reception/reservations/${reservation.body.id}/account.pdf`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .buffer(true)
      .expect('Content-Type', /application\/pdf/)
      .expect((response) => {
        expect(response.body.subarray(0, 4).toString()).toBe('%PDF');
      });

    await request(app.getHttpServer())
      .post(`/reception/reservations/${reservation.body.id}/check-out`)
      .set('Authorization', `Bearer ${receptionist.body.accessToken}`)
      .expect(201);
  });

  it('admin receives occupancy, revenue and reservation status metrics', async () => {
    const guest = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Dashboard Guest',
        email: `dashboard-${Date.now()}@example.com`,
        password: 'secret-123',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get('/dashboard/occupancy')
      .set('Authorization', `Bearer ${guest.body.accessToken}`)
      .expect(403);

    const admin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: process.env.SEED_ADMIN_EMAIL,
        password: process.env.SEED_ADMIN_PASSWORD,
      })
      .expect(200);

    const occupancy = await request(app.getHttpServer())
      .get('/dashboard/occupancy')
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .expect(200);
    expect(occupancy.body.totalRooms).toBeGreaterThanOrEqual(15);
    expect(occupancy.body.occupancyPercent).toBeGreaterThanOrEqual(0);

    const year = new Date().getFullYear();
    const revenue = await request(app.getHttpServer())
      .get('/dashboard/revenue')
      .query({ year })
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .expect(200);
    expect(revenue.body.year).toBe(year);
    expect(revenue.body.months).toHaveLength(12);

    const statuses = await request(app.getHttpServer())
      .get('/dashboard/reservations-by-status')
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .expect(200);
    expect(statuses.body).toHaveLength(5);
  });

  afterEach(async () => {
    await app.close();
  });
});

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

  afterEach(async () => {
    await app.close();
  });
});

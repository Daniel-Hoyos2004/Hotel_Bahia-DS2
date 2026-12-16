import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './app.setup.js';

describe('configureApp', () => {
  it('configures CORS with comma-separated origins', () => {
    const app = {
      get: vi.fn(() =>
        ({ get: vi.fn(() => 'https://frontend.example, http://localhost:8080') }) as unknown as ConfigService,
      ),
      useGlobalPipes: vi.fn(),
      enableCors: vi.fn(),
    } as unknown as INestApplication;

    configureApp(app);

    expect(app.enableCors).toHaveBeenCalledWith({
      origin: ['https://frontend.example', 'http://localhost:8080'],
    });
  });

  it('disables CORS when CORS_ORIGINS is empty', () => {
    const app = {
      get: vi.fn(() =>
        ({ get: vi.fn(() => '') }) as unknown as ConfigService,
      ),
      useGlobalPipes: vi.fn(),
      enableCors: vi.fn(),
    } as unknown as INestApplication;

    configureApp(app);

    expect(app.enableCors).toHaveBeenCalledWith({ origin: false });
  });
});

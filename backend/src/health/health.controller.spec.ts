import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  function createResponse() {
    return {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
  }

  it('returns database up when SELECT 1 succeeds', async () => {
    const dataSource = { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: dataSource }],
    }).compile();
    const controller = module.get(HealthController);
    const response = createResponse();

    await controller.getHealth(response as never);

    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({ status: 'ok', database: 'up' });
  });

  it('returns 503 when the database check fails', async () => {
    const dataSource = { query: vi.fn().mockRejectedValue(new Error('database unavailable')) };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: dataSource }],
    }).compile();
    const controller = module.get(HealthController);
    const response = createResponse();

    await controller.getHealth(response as never);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({ status: 'ok', database: 'down' });
  });
});

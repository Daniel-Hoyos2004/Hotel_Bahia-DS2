import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { VersionController } from './version.controller.js';

describe('VersionController', () => {
  it('returns APP_VERSION and GIT_COMMIT', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VersionController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: vi.fn((key: string) =>
              key === 'APP_VERSION' ? '1.2.3' : 'abc123',
            ),
          },
        },
      ],
    }).compile();

    expect(module.get(VersionController).getVersion()).toEqual({
      version: '1.2.3',
      commit: 'abc123',
    });
  });

  it('uses dev fallbacks', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VersionController],
      providers: [
        {
          provide: ConfigService,
          useValue: { get: vi.fn((_key: string, fallback: string) => fallback) },
        },
      ],
    }).compile();

    expect(module.get(VersionController).getVersion()).toEqual({
      version: 'dev',
      commit: 'dev',
    });
  });
});

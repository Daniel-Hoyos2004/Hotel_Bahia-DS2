import { Test } from '@nestjs/testing';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

describe('CatalogController', () => {
  let controller: CatalogController;
  const service = { findRoomTypes: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [CatalogController],
      providers: [{ provide: CatalogService, useValue: service }],
    }).compile();
    controller = module.get(CatalogController);
  });

  it('findRoomTypes pasa los filtros al servicio', async () => {
    const query = { guests: 2, maxPrice: 300000 };
    service.findRoomTypes.mockResolvedValue([]);
    await controller.findRoomTypes(query);
    expect(service.findRoomTypes).toHaveBeenCalledWith(query);
  });
});
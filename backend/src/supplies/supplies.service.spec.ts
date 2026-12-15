import { NotFoundException } from '@nestjs/common';
import { SuppliesService } from './supplies.service.js';
import { SupplyCategory } from './supply-category.enum.js';

describe('SuppliesService', () => {
  function createService(supplies: Array<Record<string, unknown>> = []) {
    const repository = {
      find: vi.fn().mockResolvedValue(supplies),
      findOne: vi.fn().mockResolvedValue(supplies[0] ?? null),
      save: vi.fn(async (value) => value),
      createQueryBuilder: vi.fn(),
    };
    return { service: new SuppliesService(repository as never), repository };
  }

  it('maps supply quantities and hides unit prices outside minibar', async () => {
    const towel = {
      id: 1,
      roomId: 101,
      supplyItemId: 1,
      quantity: 3,
      minQuantity: 2,
      supplyItem: {
        name: 'Toalla',
        category: SupplyCategory.TOWEL,
        unitPrice: null,
      },
      room: { number: '101' },
    };
    const { service } = createService([towel]);
    await expect(service.findByRoom(101)).resolves.toEqual([
      {
        id: 1,
        supplyItemId: 1,
        name: 'Toalla',
        category: SupplyCategory.TOWEL,
        quantity: 3,
        minQuantity: 2,
        unitPrice: null,
      },
    ]);
  });

  it('updates a supply quantity', async () => {
    const supply = {
      id: 1,
      roomId: 101,
      supplyItemId: 1,
      quantity: 1,
      minQuantity: 2,
      supplyItem: { name: 'Toalla', category: SupplyCategory.TOWEL, unitPrice: null },
      room: { number: '101' },
    };
    const { service } = createService([supply]);
    await expect(service.updateQuantity(1, 8)).resolves.toMatchObject({ quantity: 8 });
  });

  it('rejects an unknown supply record', async () => {
    const { service } = createService([]);
    await expect(service.updateQuantity(999, 2)).rejects.toBeInstanceOf(NotFoundException);
  });
});

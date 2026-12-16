import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoomSupply } from './room-supply.entity.js';

@Injectable()
export class SuppliesService {
  constructor(
    @InjectRepository(RoomSupply)
    private readonly repository: Repository<RoomSupply>,
  ) {}

  async findByRoom(roomId: number): Promise<Array<Record<string, unknown>>> {
    const supplies = await this.repository.find({
      where: { roomId },
      relations: { supplyItem: true, room: true },
      order: { id: 'ASC' },
    });
    return supplies.map((supply) => ({
      id: supply.id,
      supplyItemId: supply.supplyItemId,
      name: supply.supplyItem.name,
      category: supply.supplyItem.category,
      quantity: supply.quantity,
      minQuantity: supply.minQuantity,
      unitPrice: supply.supplyItem.category === 'MINIBAR' ? supply.supplyItem.unitPrice : null,
    }));
  }

  async updateQuantity(id: number, quantity: number): Promise<RoomSupply> {
    const supply = await this.repository.findOne({
      where: { id },
      relations: { supplyItem: true, room: true },
    });
    if (!supply) throw new NotFoundException(`No existe el registro de dotacion ${id}`);
    supply.quantity = quantity;
    return this.repository.save(supply);
  }

  async findAlerts(): Promise<Array<Record<string, unknown>>> {
    const supplies = await this.repository
      .createQueryBuilder('supply')
      .innerJoinAndSelect('supply.supplyItem', 'item')
      .innerJoinAndSelect('supply.room', 'room')
      .where('supply.quantity <= supply.minQuantity')
      .orderBy('room.number', 'ASC')
      .addOrderBy('item.name', 'ASC')
      .getMany();

    return supplies.map((supply) => ({
      id: supply.id,
      roomId: supply.roomId,
      roomNumber: supply.room.number,
      name: supply.supplyItem.name,
      category: supply.supplyItem.category,
      quantity: supply.quantity,
      minQuantity: supply.minQuantity,
    }));
  }
}

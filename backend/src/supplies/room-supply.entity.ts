import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Room } from '../rooms/room.entity.js';
import { SupplyItem } from './supply-item.entity.js';

@Entity({ name: 'room_supplies' })
export class RoomSupply {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'room_id', type: 'int' })
  roomId!: number;

  @ManyToOne(() => Room, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'room_id' })
  room!: Room;

  @Column({ name: 'supply_item_id', type: 'int' })
  supplyItemId!: number;

  @ManyToOne(() => SupplyItem, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'supply_item_id' })
  supplyItem!: SupplyItem;

  @Column({ type: 'int', default: 0 })
  quantity!: number;

  @Column({ name: 'min_quantity', type: 'int', default: 0 })
  minQuantity!: number;
}

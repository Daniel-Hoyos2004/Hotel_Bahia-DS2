import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { RoomType } from '../room-types/room-type.entity.js';
import { RoomStatus } from './room-status.enum.js';

@Entity({ name: 'rooms' })
export class Room {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 10, unique: true })
  number!: string;

  @Column({ type: 'int' })
  floor!: number;

  @Column({ type: 'varchar', length: 20, default: RoomStatus.AVAILABLE })
  status!: RoomStatus;

  @Column({ name: 'room_type_id', type: 'int' })
  roomTypeId!: number;

  @ManyToOne(() => RoomType, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'room_type_id' })
  roomType!: RoomType;
}
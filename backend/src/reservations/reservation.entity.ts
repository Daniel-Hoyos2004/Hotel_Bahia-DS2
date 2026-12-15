import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Room } from '../rooms/room.entity.js';
import { ReservationStatus } from './reservation-status.enum.js';
import { User } from '../users/user.entity.js';

@Entity({ name: 'reservations' })
export class Reservation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  code!: string;

  @Column({ name: 'room_id', type: 'int' })
  roomId!: number;

  @ManyToOne(() => Room, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'room_id' })
  room!: Room;

  // Fechas sin hora, en formato AAAA-MM-DD
  @Column({ name: 'check_in', type: 'date' })
  checkIn!: string;

  @Column({ name: 'check_out', type: 'date' })
  checkOut!: string;

  @Column({ type: 'int' })
  guests!: number;

  @Column({ type: 'varchar', length: 20, default: ReservationStatus.PENDING })
  status!: ReservationStatus;

  // Montos en pesos colombianos
  @Column({ name: 'total_amount', type: 'int' })
  totalAmount!: number;

  @Column({ name: 'cancellation_fee', type: 'int', default: 0 })
  cancellationFee!: number;

  @Column({ name: 'guest_name', type: 'varchar', length: 120 })
  guestName!: string;

  @Column({ name: 'guest_email', type: 'varchar', length: 160 })
  guestEmail!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt!: Date | null;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;
}
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'room_types' })
export class RoomType {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 80, unique: true })
  name!: string;

  @Column({ type: 'text', default: '' })
  description!: string;

  @Column({ type: 'int' })
  capacity!: number;

  // Tarifa por noche en pesos colombianos (entero, sin centavos)
  @Column({ name: 'base_rate', type: 'int' })
  baseRate!: number;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  amenities!: string[];

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  images!: string[];
}
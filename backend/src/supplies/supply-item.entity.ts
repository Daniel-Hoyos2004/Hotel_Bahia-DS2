import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { SupplyCategory } from './supply-category.enum.js';

@Entity({ name: 'supply_items' })
export class SupplyItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 120, unique: true })
  name!: string;

  @Column({ type: 'varchar', length: 20 })
  category!: SupplyCategory;

  @Column({ name: 'unit_price', type: 'int', nullable: true })
  unitPrice!: number | null;
}

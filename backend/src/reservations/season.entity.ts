import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Rango de fechas con recargo (temporada alta). Ambos extremos son inclusivos.
@Entity({ name: 'seasons' })
export class Season {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 80 })
  name!: string;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date' })
  endDate!: string;

  @Column({ name: 'surcharge_percent', type: 'int' })
  surchargePercent!: number;
}
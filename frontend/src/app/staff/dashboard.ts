import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Feedback, Task } from './workspace';
import { todayIso } from '../core/dates';
import { CopPipe } from '../core/pipes/cop.pipe';
import { ReservationStatus } from '../core/models';
import { RESERVATION_STATUS_LABEL } from '../core/reservation-status';
interface Metrics {
  occupancy: { date: string; occupiedRooms: number; totalRooms: number; occupancyPercent: number };
  revenue: { year: number; months: { month: string; revenue: number }[] };
  statuses: { status: ReservationStatus; count: number }[];
}
export function scale(values: number[]) {
  return Math.max(1, ...values);
}
@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, Feedback, CopPipe],
  template: ` <h1>Indicadores</h1>
    <form class="fila" #f="ngForm" (ngSubmit)="f.valid && load()">
      <label class="campo"
        >Fecha de ocupación<input type="date" required name="date" [(ngModel)]="date"
      /></label>
      <label class="campo"
        >Año de ingresos<input
          type="number"
          min="1000"
          max="9999"
          required
          name="year"
          [(ngModel)]="year"
      /></label>
      <button class="btn" [disabled]="busy() || f.invalid || year % 1 !== 0">Consultar</button>
    </form>
    <app-feedback [task]="this" />
    @if (data(); as d) {
      <section class="panel">
        <h2>Ocupación · {{ d.occupancy.date }}</h2>
        <p class="fila">
          <strong>{{ d.occupancy.occupancyPercent }} %</strong>{{ d.occupancy.occupiedRooms }} de
          {{ d.occupancy.totalRooms }} habitaciones
        </p>
        <div class="pista"><span [style.width.%]="d.occupancy.occupancyPercent"></span></div>
      </section>
      <section class="panel">
        <h2>Ingresos · {{ d.revenue.year }}</h2>
        @for (m of d.revenue.months; track m.month) {
          <div class="metrica">
            <span>{{ m.month }}</span>
            <div class="pista"><span [style.width.%]="(100 * m.revenue) / maxAmount"></span></div>
            <strong>{{ m.revenue | cop }}</strong>
          </div>
        } @empty {
          <p>Sin ingresos.</p>
        }
      </section>
      <section class="panel">
        <h2>Reservas por estado</h2>
        <p>Histórico completo</p>
        @for (s of d.statuses; track s.status) {
          <div class="metrica">
            <span>{{ labels[s.status] }}</span>
            <div class="pista"><span [style.width.%]="(100 * s.count) / maxCount"></span></div>
            <strong>{{ s.count }}</strong>
          </div>
        } @empty {
          <p>Sin reservas.</p>
        }
      </section>
    }`,
})
export class Dashboard extends Task {
  date = todayIso();
  year = Number(this.date.slice(0, 4));
  labels = RESERVATION_STATUS_LABEL;
  data = signal<Metrics | null>(null);
  maxAmount = 1;
  maxCount = 1;
  constructor() {
    super();
    this.load();
  }
  load() {
    this.data.set(null);
    this.run(
      forkJoin({
        occupancy: this.api.get<Metrics['occupancy']>('/dashboard/occupancy?date=' + this.date),
        revenue: this.api.get<Metrics['revenue']>('/dashboard/revenue?year=' + this.year),
        statuses: this.api.get<Metrics['statuses']>('/dashboard/reservations-by-status'),
      }),
      (d) => {
        this.maxAmount = scale(d.revenue.months.map((m) => m.revenue));
        this.maxCount = scale(d.statuses.map((s) => s.count));
        this.data.set(d);
      },
    );
  }
}

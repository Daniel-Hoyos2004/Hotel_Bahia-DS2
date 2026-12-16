import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Feedback, Task } from './workspace';
import { Calendar } from './contracts';
import { todayIso } from '../core/dates';
import { RESERVATION_STATUS_LABEL, RESERVATION_STATUS_CLASS } from '../core/reservation-status';

@Component({
  selector: 'app-calendar',
  imports: [FormsModule, Feedback, RouterLink],
  template: ` <h1>Ocupación</h1>
    <label class="campo"
      >Mes<input type="month" [(ngModel)]="month" (change)="load()" [disabled]="busy()"
    /></label>
    <app-feedback [task]="this" />
    @if (data(); as cal) {
      <p>Los días con reserva abren su detalle. El guion indica un día sin reserva.</p>
      <div class="tabla" tabindex="0" role="region" aria-label="Calendario mensual">
        <table>
          <caption>
            Habitaciones por día ·
            {{
              cal.month
            }}
          </caption>
          <thead>
            <tr>
              <th>Habitación</th>
              @for (day of cal.days; track day) {
                <th>{{ day.slice(-2) }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (room of cal.rooms; track room.roomId) {
              <tr>
                <th>{{ room.number }} · {{ room.roomType }}</th>
                @for (cell of room.occupancy; track $index) {
                  <td>
                    @if (cell) {
                      <a
                        [class]="'etiqueta ' + styles[cell.status]"
                        [routerLink]="['/reservas', cell.code]"
                        [title]="cell.guestName + ' · ' + cell.code + ' · ' + labels[cell.status]"
                        [attr.aria-label]="cell.code + ' ' + labels[cell.status]"
                        >{{ labels[cell.status].slice(0, 2) }}</a
                      >
                    } @else {
                      –
                    }
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td>No hay habitaciones.</td>
              </tr>
            }
          </tbody>
          <tfoot>
            <tr>
              <th>Ocupadas / total</th>
              @for (s of cal.summary; track s.date) {
                <td>{{ s.occupiedRooms }}/{{ s.totalRooms }}</td>
              }
            </tr>
          </tfoot>
        </table>
      </div>
    }`,
})
export class CalendarPage extends Task {
  month = todayIso().slice(0, 7);
  data = signal<Calendar | null>(null);
  labels = RESERVATION_STATUS_LABEL;
  styles = RESERVATION_STATUS_CLASS;
  constructor() {
    super();
    this.load();
  }
  load() {
    this.data.set(null);
    if (this.month)
      this.run(
        this.api.get<Calendar>('/availability/calendar?month=' + encodeURIComponent(this.month)),
        (c) => this.data.set(c),
      );
  }
}

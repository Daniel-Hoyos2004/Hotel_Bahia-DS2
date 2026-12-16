import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { Reservation } from '../core/models';
import { errorMessage } from '../core/http-error';
import { StatusBadge } from '../shared/status-badge';
import { CopPipe } from '../core/pipes/cop.pipe';
@Component({
  selector: 'app-mine',
  imports: [RouterLink, StatusBadge, CopPipe],
  template: ` <section class="contenedor estancia">
    <h1>Mis reservas</h1>
    <a routerLink="/habitaciones">Buscar otra estancia</a>
    @if (error()) {
      <p role="alert">{{ error() }}</p>
    } @else if (rows(); as list) {
      @for (r of list; track r.id) {
        <article class="panel fila">
          <a [routerLink]="['/reservas', r.code]">{{ r.code }} · Hab. {{ r.room.number }}</a>
          <span>{{ r.checkIn }} → {{ r.checkOut }}</span
          ><strong>{{ r.totalAmount | cop }}</strong
          ><app-status-badge [status]="r.status" />
        </article>
      } @empty {
        <p>Todavía no tienes reservas.</p>
      }
    } @else {
      <p role="status">Buscando tus reservas…</p>
    }
  </section>`,
})
export class Mine {
  rows = signal<Reservation[] | null>(null);
  error = signal('');
  constructor() {
    inject(ApiService)
      .get<Reservation[]>('/reservations/mine')
      .subscribe({ next: (r) => this.rows.set(r), error: (e) => this.error.set(errorMessage(e)) });
  }
}

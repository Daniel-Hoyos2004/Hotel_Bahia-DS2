import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { Feedback, Task } from './workspace';
import { Supply, Alert } from './contracts';
import { Room } from '../core/models';
import { CopPipe } from '../core/pipes/cop.pipe';

@Component({
  selector: 'app-supplies',
  imports: [FormsModule, Feedback, CopPipe],
  template: ` <h1>Dotación</h1>
    <app-feedback [task]="this" />
    <fieldset [disabled]="busy()">
      <label class="campo"
        >Habitación<select [(ngModel)]="room" (change)="load()">
          <option [ngValue]="0">Elige una habitación</option>
          @for (r of rooms(); track r.id) {
            <option [ngValue]="r.id">{{ r.number }} · {{ r.roomType.name }}</option>
          }
        </select></label
      >
      @if (room) {
        @for (s of stock(); track s.id) {
          <form
            class="panel fila"
            #f="ngForm"
            (ngSubmit)="f.valid && save(s.id, qty.valueAsNumber)"
          >
            <div>
              <strong>{{ s.name }}</strong> · {{ categories[s.category] }}
              @if (s.unitPrice !== null) {
                <span> · {{ s.unitPrice | cop }}</span>
              }
              <br /><span class="etiqueta" [class.etiqueta-aviso]="s.quantity <= s.minQuantity"
                >Actual {{ s.quantity }} · Mínimo {{ s.minQuantity }}</span
              >
            </div>
            <label class="campo"
              >Nueva existencia<input
                #qty
                name="qty"
                type="number"
                min="0"
                step="1"
                required
                [ngModel]="s.quantity"
            /></label>
            <button
              class="btn"
              [disabled]="
                f.invalid || qty.valueAsNumber === s.quantity || qty.valueAsNumber % 1 !== 0
              "
            >
              Actualizar
            </button>
          </form>
        } @empty {
          @if (!busy() && !error()) {
            <p>Sin dotación registrada.</p>
          }
        }
      }
      <h2>Alertas de inventario</h2>
      @for (a of alerts(); track a.id) {
        <div class="panel fila">
          <strong>{{ a.roomNumber }} · {{ a.name }}</strong
          ><span>Quedan {{ a.quantity }} · Mínimo {{ a.minQuantity }}</span>
          <button class="btn btn-secundario" (click)="room = a.roomId; load()">Revisar</button>
        </div>
      } @empty {
        @if (!busy() && !error()) {
          <p>Sin alertas activas.</p>
        }
      }
    </fieldset>`,
})
export class Supplies extends Task {
  categories = { TOWEL: 'Toallas', KIT: 'Kit', MINIBAR: 'Minibar' };
  room = 0;
  rooms = signal<Room[]>([]);
  alerts = signal<Alert[]>([]);
  stock = signal<Supply[]>([]);
  constructor() {
    super();
    this.load();
  }
  load(update?: { id: number; quantity: number }) {
    this.stock.set([]);
    const action: Observable<unknown> = update
      ? this.api.patch('/supplies/' + update.id, { quantity: update.quantity })
      : of(null);
    this.run(
      action.pipe(
        switchMap(() =>
          forkJoin({
            rooms: this.api.get<Room[]>('/rooms'),
            alerts: this.api.get<Alert[]>('/supplies/alerts'),
            items: this.room ? this.api.get<Supply[]>('/supplies/rooms/' + this.room) : of([]),
          }),
        ),
      ),
      (v) => {
        this.rooms.set(v.rooms);
        this.alerts.set(v.alerts);
        this.stock.set(v.items);
      },
      update ? 'Existencias actualizadas.' : '',
    );
  }
  save(id: number, quantity: number) {
    if (Number.isInteger(quantity) && quantity >= 0) this.load({ id, quantity });
  }
}

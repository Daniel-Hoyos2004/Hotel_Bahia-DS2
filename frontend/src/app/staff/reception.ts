import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of, switchMap } from 'rxjs';
import { Feedback, Task } from './workspace';
import { Supply, Account } from './contracts';
import { Room, Reservation, ReservationStatus } from '../core/models';
import { RESERVATION_STATUS_LABEL } from '../core/reservation-status';
import { CopPipe } from '../core/pipes/cop.pipe';
import { StatusBadge } from '../shared/status-badge';

@Component({
  selector: 'app-reception',
  imports: [FormsModule, Feedback, RouterLink, CopPipe, StatusBadge],
  templateUrl: './reception.html',
})
export class Reception extends Task {
  list = signal<Reservation[]>([]);
  selected = signal<Reservation | null>(null);
  rooms = signal<Room[]>([]);
  items = signal<Supply[]>([]);
  account = signal<Account | null>(null);
  labels = RESERVATION_STATUS_LABEL;
  statuses = Object.keys(this.labels) as ReservationStatus[];
  status: ReservationStatus | null = null;
  destination = 0;
  product = 0;
  quantity = 1;
  constructor() {
    super();
    this.load();
  }
  load() {
    this.selected.set(null);
    this.list.set([]);
    this.run(this.api.listReservations(this.status), (rows) => this.list.set(rows));
  }
  private path(id: number) {
    return '/reception/reservations/' + id + '/';
  }
  private details(id: number) {
    return this.api.get<Reservation>('/reservations/' + id).pipe(
      switchMap((r) =>
        forkJoin({
          r: of(r),
          rooms: ['CONFIRMED', 'IN_PROGRESS'].includes(r.status)
            ? this.api.get<Room[]>('/rooms')
            : of([]),
          stock:
            r.status === 'IN_PROGRESS'
              ? this.api.get<Supply[]>('/supplies/rooms/' + r.roomId)
              : of([]),
          account: this.api.get<Account>(this.path(id) + 'account'),
        }),
      ),
    );
  }
  open(id: number, action?: 'check-in' | 'check-out' | 'change-room' | 'consumptions') {
    if (this.busy()) return;
    if (
      action === 'check-out' &&
      !confirm('¿Registrar la salida y dejar la habitación en limpieza?')
    )
      return;
    const body =
      action === 'change-room'
        ? { newRoomId: this.destination }
        : action === 'consumptions'
          ? { supplyItemId: this.product, quantity: this.quantity }
          : {};
    const request = action ? this.api.post(this.path(id) + action, body) : of(null);
    this.selected.set(null);
    this.run(
      request.pipe(switchMap(() => this.details(id))),
      ({ r, rooms, stock, account }) => {
        this.destination = 0;
        this.product = 0;
        this.quantity = 1;
        this.selected.set(r);
        this.rooms.set(
          rooms.filter(
            (x) => x.id !== r.roomId && x.status === 'AVAILABLE' && x.roomType.capacity >= r.guests,
          ),
        );
        this.account.set(account);
        this.items.set(stock.filter((x) => x.category === 'MINIBAR' && x.quantity > 0));
      },
      action ? 'Operación registrada.' : '',
    );
  }
  download(r: Reservation) {
    this.run(this.api.pdf(r.id), (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cuenta-' + r.code + '.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
}

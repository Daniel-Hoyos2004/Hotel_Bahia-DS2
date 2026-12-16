import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { inject } from '@angular/core';
import { Observable, forkJoin, of, switchMap } from 'rxjs';
import { Room, RoomStatus, RoomType } from '../core/models';
import { Feedback, Task } from './workspace';
import { CopPipe } from '../core/pipes/cop.pipe';
type Kind = Omit<RoomType, 'stay'>;
export const roomStates: Record<RoomStatus, string> = {
  AVAILABLE: 'Disponible',
  OCCUPIED: 'Ocupada',
  CLEANING: 'En limpieza',
  MAINTENANCE: 'En mantenimiento',
};
export function splitList(text: string) {
  return text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
}
@Component({
  selector: 'app-inventory',
  imports: [FormsModule, Feedback, CopPipe],
  templateUrl: './inventory.html',
})
export class Inventory extends Task {
  types = inject(ActivatedRoute).snapshot.data['types'] === true;
  path = this.types ? '/room-types' : '/rooms';
  rooms = signal<Room[]>([]);
  kinds = signal<Kind[]>([]);
  states = Object.keys(roomStates) as RoomStatus[];
  labels = roomStates;
  id: number | null = null;
  room = { number: '', floor: 0, roomTypeId: 0, status: 'AVAILABLE' as RoomStatus };
  kind = { name: '', description: '', capacity: 1, baseRate: 1, images: '', amenities: '' };
  constructor() {
    super();
    this.reload();
  }
  reload(change: Observable<unknown> = of(null), message = '') {
    this.run(
      change.pipe(
        switchMap(() =>
          forkJoin({
            rooms: this.types ? of([]) : this.api.get<Room[]>('/rooms'),
            types: this.session.admin() ? this.api.get<Kind[]>('/room-types') : of([]),
          }),
        ),
      ),
      (data) => {
        this.rooms.set(data.rooms);
        this.kinds.set(data.types);
        this.id = null;
      },
      message,
    );
  }
  editRoom(r?: Room) {
    this.id = r?.id ?? 0;
    this.room = {
      number: r?.number ?? '',
      floor: r?.floor ?? 0,
      status: r?.status ?? 'AVAILABLE',
      roomTypeId: r?.roomTypeId ?? this.kinds()[0]?.id ?? 0,
    };
  }
  editType(t?: Kind) {
    this.id = t?.id ?? 0;
    this.kind = {
      name: t?.name ?? '',
      description: t?.description ?? '',
      capacity: t?.capacity ?? 2,
      baseRate: t?.baseRate ?? 180000,
      images: t?.images.join('\n') ?? '',
      amenities: t?.amenities.join('\n') ?? '',
    };
  }
  save() {
    if (this.id === null) return;
    const data = this.types
      ? {
          ...this.kind,
          name: this.kind.name.trim(),
          images: splitList(this.kind.images),
          amenities: splitList(this.kind.amenities),
        }
      : this.session.admin()
        ? { ...this.room, number: this.room.number.trim() }
        : { status: this.room.status };
    if (!this.session.admin() && (this.types || !this.id)) return;
    this.reload(
      this.id ? this.api.patch(this.path + '/' + this.id, data) : this.api.post(this.path, data),
      'Cambios guardados.',
    );
  }
  remove(id: number, name: string) {
    if (
      this.session.admin() &&
      confirm('¿Eliminar ' + name + '? Esta acción no se puede deshacer.')
    )
      this.reload(this.api.remove(this.path + '/' + id), 'Registro eliminado.');
  }
}

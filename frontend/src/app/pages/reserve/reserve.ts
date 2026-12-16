import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { formatDeadline } from '../../core/cancellation';
import { nightsBetween, todayIso, validateStay } from '../../core/dates';
import { errorMessage } from '../../core/http-error';
import { Room } from '../../core/models';
import { CopPipe } from '../../core/pipes/cop.pipe';
import { StateMessage } from '../../shared/state-message';

interface Stay {
  checkIn: string;
  checkOut: string;
  guests: number;
}

@Component({
  selector: 'app-reserve',
  imports: [ReactiveFormsModule, RouterLink, CopPipe, StateMessage],
  templateUrl: './reserve.html',
  styleUrl: './reserve.css',
})
export class Reserve {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly today = todayIso();
  protected readonly searchForm = new FormGroup({
    checkIn: new FormControl('', { nonNullable: true }),
    checkOut: new FormControl('', { nonNullable: true }),
    guests: new FormControl<number | null>(2),
  });
  protected readonly guestForm = new FormGroup({
    guestName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(120)] }),
    guestEmail: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });

  protected readonly roomTypeId = signal<number | null>(null);
  protected readonly stay = signal<Stay | null>(null);
  protected readonly status = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  protected readonly rooms = signal<Room[]>([]);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly searchError = signal('');
  protected readonly loadError = signal('');
  protected readonly submitError = signal('');
  protected readonly conflict = signal(false);
  protected readonly selectionError = signal(false);
  protected readonly submitting = signal(false);

  protected readonly nights = computed(() => {
    const s = this.stay();
    return s ? nightsBetween(s.checkIn, s.checkOut) : 0;
  });
  protected readonly selectedRoom = computed(() => this.rooms().find((r) => r.id === this.selectedId()) ?? null);
  /** Aproximación con la tarifa base; el total real (con recargos) lo calcula el backend al reservar. */
  protected readonly estimated = computed(() => {
    const room = this.selectedRoom();
    return room ? room.roomType.baseRate * this.nights() : 0;
  });
  protected readonly deadline = computed(() => {
    const s = this.stay();
    return s ? formatDeadline(s.checkIn) : '';
  });

  constructor() {
    const typeId = Number(this.query.get('roomTypeId'));
    this.roomTypeId.set(Number.isInteger(typeId) && typeId > 0 ? typeId : null);
    const guests = Number(this.query.get('guests'));
    this.searchForm.patchValue({
      checkIn: this.query.get('checkIn') ?? '',
      checkOut: this.query.get('checkOut') ?? '',
      guests: Number.isInteger(guests) && guests > 0 ? guests : 2,
    });
    const { checkIn, checkOut } = this.searchForm.getRawValue();
    if (checkIn && checkOut) this.search();
  }

  protected search(): void {
    this.conflict.set(false);
    this.submitError.set('');
    const { checkIn, checkOut, guests } = this.searchForm.getRawValue();
    const error = !checkIn || !checkOut ? 'Indica la fecha de entrada y la de salida.' : validateStay(checkIn, checkOut);
    if (error) return this.searchError.set(error);
    if (!guests || guests < 1 || guests > 10) return this.searchError.set('Los huéspedes deben ser entre 1 y 10.');
    this.searchError.set('');
    this.stay.set({ checkIn, checkOut, guests });
    this.selectedId.set(null);
    this.loadRooms();
  }

  protected clearTypeFilter(): void {
    this.roomTypeId.set(null);
    this.search();
  }

  private loadRooms(): void {
    const stay = this.stay();
    if (!stay) return;
    this.status.set('loading');
    this.api.getAvailability({ ...stay, roomTypeId: this.roomTypeId() }).subscribe({
      next: (rooms) => {
        this.rooms.set(rooms);
        this.status.set('ready');
      },
      error: (err: unknown) => {
        this.loadError.set(errorMessage(err));
        this.status.set('error');
      },
    });
  }

  protected select(id: number): void {
    this.selectedId.set(id);
    this.selectionError.set(false);
  }

  protected reserve(): void {
    const stay = this.stay();
    const room = this.selectedRoom();
    this.guestForm.markAllAsTouched();
    this.selectionError.set(!room);
    if (!stay || !room || this.guestForm.invalid) return;

    this.submitting.set(true);
    this.submitError.set('');
    this.conflict.set(false);
    const { guestName, guestEmail } = this.guestForm.getRawValue();
    this.api
      .createReservation({ roomId: room.id, ...stay, guestName: guestName.trim(), guestEmail: guestEmail.trim() })
      .subscribe({
        next: (reservation) => {
          this.submitting.set(false);
          void this.router.navigate(['/reservas', reservation.code]);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.submitError.set(errorMessage(err));
          // 409: otra persona se quedó con la habitación. Se actualiza la lista para elegir otra.
          if ((err as { status?: number }).status === 409) {
            this.conflict.set(true);
            this.selectedId.set(null);
            this.loadRooms();
          }
        },
      });
  }
}

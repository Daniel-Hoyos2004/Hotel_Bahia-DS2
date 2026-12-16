import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { formatDeadline, isFreeCancellation } from '../../core/cancellation';
import { formatDate, nightsBetween } from '../../core/dates';
import { errorMessage } from '../../core/http-error';
import { Reservation } from '../../core/models';
import { CopPipe } from '../../core/pipes/cop.pipe';
import { StateMessage } from '../../shared/state-message';
import { StatusBadge } from '../../shared/status-badge';

@Component({
  selector: 'app-reservation-detail',
  imports: [RouterLink, CopPipe, StateMessage, StatusBadge],
  templateUrl: './reservation-detail.html',
  styleUrl: './reservation-detail.css',
})
export class ReservationDetail {
  private readonly api = inject(ApiService);

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly reservation = signal<Reservation | null>(null);
  protected readonly loadError = signal('');
  protected readonly actionError = signal('');
  protected readonly busy = signal(false);
  protected readonly confirmingCancel = signal(false);
  protected readonly code = signal('');

  protected readonly formatDate = formatDate;
  protected readonly nights = computed(() => {
    const r = this.reservation();
    return r ? nightsBetween(r.checkIn, r.checkOut) : 0;
  });
  protected readonly canConfirm = computed(() => this.reservation()?.status === 'PENDING');
  protected readonly canCancel = computed(() => ['PENDING', 'CONFIRMED'].includes(this.reservation()?.status ?? ''));
  protected readonly deadline = computed(() => {
    const r = this.reservation();
    return r ? formatDeadline(r.checkIn) : '';
  });
  protected readonly freeNow = computed(() => {
    const r = this.reservation();
    return r ? isFreeCancellation(r.checkIn) : false;
  });

  constructor() {
    inject(ActivatedRoute)
      .paramMap.pipe(
        map((params) => params.get('code') ?? ''),
        tap((code) => {
          this.code.set(code);
          this.state.set('loading');
          this.confirmingCancel.set(false);
          this.actionError.set('');
        }),
        switchMap((code) =>
          this.api.getReservationByCode(code).pipe(
            map((reservation) => ({ reservation, failure: '' })),
            catchError((err: unknown) => of({ reservation: null, failure: errorMessage(err) })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ reservation, failure }) => {
        this.reservation.set(reservation);
        this.loadError.set(failure);
        this.state.set(failure ? 'error' : 'ready');
      });
  }

  protected confirm(): void {
    const r = this.reservation();
    if (r) this.run(this.api.confirmReservation(r.id));
  }

  protected askCancel(): void {
    this.confirmingCancel.set(true);
  }

  protected keep(): void {
    this.confirmingCancel.set(false);
  }

  protected cancel(): void {
    const r = this.reservation();
    if (r) this.run(this.api.cancelReservation(r.id));
  }

  private run(action: Observable<Reservation>): void {
    this.busy.set(true);
    this.actionError.set('');
    action.subscribe({
      next: (updated) => {
        this.reservation.set(updated);
        this.confirmingCancel.set(false);
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.actionError.set(errorMessage(err));
        this.busy.set(false);
      },
    });
  }
}

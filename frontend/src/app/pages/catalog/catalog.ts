import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { todayIso, validateStay } from '../../core/dates';
import { errorMessage } from '../../core/http-error';
import { CatalogFilters, RoomType } from '../../core/models';
import { RoomCard } from '../../shared/room-card';
import { StateMessage } from '../../shared/state-message';
import { filtersFromParams, paramsFromFilters } from './catalog-params';

@Component({
  selector: 'app-catalog',
  imports: [ReactiveFormsModule, RoomCard, StateMessage],
  templateUrl: './catalog.html',
  styleUrl: './catalog.css',
})
export class Catalog {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly today = todayIso();
  protected readonly form = new FormGroup({
    checkIn: new FormControl('', { nonNullable: true }),
    checkOut: new FormControl('', { nonNullable: true }),
    guests: new FormControl<number | null>(null),
    roomTypeId: new FormControl<number | null>(null),
    minPrice: new FormControl<number | null>(null),
    maxPrice: new FormControl<number | null>(null),
  });

  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly rooms = signal<RoomType[]>([]);
  protected readonly typeOptions = signal<RoomType[]>([]);
  protected readonly error = signal('');
  protected readonly formError = signal('');
  protected readonly hasStay = signal(false);
  protected readonly stayQuery = signal<Params>({});

  constructor() {
    // Lista completa solo para llenar el selector de tipos; si falla, el selector queda vacío.
    this.api
      .getRoomTypes()
      .pipe(takeUntilDestroyed())
      .subscribe({ next: (types) => this.typeOptions.set(types), error: () => undefined });

    // La URL es la fuente de verdad: cada cambio de filtros navega y vuelve a consultar.
    combineLatest([this.route.queryParamMap, this.reload$])
      .pipe(
        map(([params]) => filtersFromParams(params)),
        tap((filters) => {
          this.form.patchValue({
            checkIn: filters.checkIn ?? '',
            checkOut: filters.checkOut ?? '',
            guests: filters.guests ?? null,
            roomTypeId: filters.roomTypeId ?? null,
            minPrice: filters.minPrice ?? null,
            maxPrice: filters.maxPrice ?? null,
          });
          this.hasStay.set(!!filters.checkIn && !!filters.checkOut);
          this.stayQuery.set(
            paramsFromFilters({ checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.guests }),
          );
          this.status.set('loading');
        }),
        switchMap((filters) =>
          this.api.getRoomTypes(filters).pipe(
            map((rooms) => ({ rooms, failure: null as string | null })),
            catchError((err) => of({ rooms: [] as RoomType[], failure: errorMessage(err) })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ rooms, failure }) => {
        this.rooms.set(rooms);
        this.error.set(failure ?? '');
        this.status.set(failure ? 'error' : 'ready');
      });
  }

  protected search(): void {
    const { checkIn, checkOut, guests, roomTypeId, minPrice, maxPrice } = this.form.getRawValue();
    const stayError = validateStay(checkIn, checkOut);
    if (stayError) return this.formError.set(stayError);
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      return this.formError.set('El precio mínimo no puede ser mayor que el máximo.');
    }
    this.formError.set('');
    const filters: CatalogFilters = { checkIn, checkOut, guests, roomTypeId, minPrice, maxPrice };
    void this.router.navigate([], { relativeTo: this.route, queryParams: paramsFromFilters(filters) });
  }

  protected clear(): void {
    this.formError.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  protected retry(): void {
    this.reload$.next();
  }
}

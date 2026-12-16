import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from './app-config';
import {
  AvailabilityQuery,
  BackendVersion,
  CatalogFilters,
  CreateReservationRequest,
  Reservation,
  ReservationStatus,
  Room,
  RoomType,
} from './models';

/** Servicio centralizado: toda llamada HTTP al backend pasa por aquí. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  private url(path: string): string {
    return `${this.config.apiUrl}${path}`;
  }

  /** Solo envía los parámetros que tienen valor para no mandar "guests=" vacío. */
  private params(values: Record<string, string | number | null | undefined>): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }

  remove(path: string) {
    return this.http.delete<void>(this.url(path));
  }
  patch(path: string, body: unknown) {
    return this.http.patch(this.url(path), body);
  }
  pdf(id: number) {
    return this.http.get(this.url('/reception/reservations/' + id + '/account.pdf'), {
      responseType: 'blob',
    });
  }
  get<T>(path: string) {
    return this.http.get<T>(this.url(path));
  }
  post<T>(path: string, body: unknown) {
    return this.http.post<T>(this.url(path), body);
  }
  getRoomTypes(filters: CatalogFilters = {}): Observable<RoomType[]> {
    return this.http.get<RoomType[]>(this.url('/catalog/room-types'), {
      params: this.params({ ...filters }),
    });
  }

  getAvailability(query: AvailabilityQuery): Observable<Room[]> {
    return this.http.get<Room[]>(this.url('/availability'), { params: this.params({ ...query }) });
  }

  createReservation(body: CreateReservationRequest): Observable<Reservation> {
    return this.http.post<Reservation>(this.url('/reservations'), body);
  }

  listReservations(status?: ReservationStatus | null): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url('/reservations'), {
      params: this.params({ status }),
    });
  }

  getReservationByCode(code: string): Observable<Reservation> {
    return this.http.get<Reservation>(this.url(`/reservations/code/${encodeURIComponent(code)}`));
  }

  confirmReservation(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(this.url(`/reservations/${id}/confirm`), {});
  }

  cancelReservation(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(this.url(`/reservations/${id}/cancel`), {});
  }

  getBackendVersion(): Observable<BackendVersion> {
    return this.http.get<BackendVersion>(this.url('/version'));
  }
}

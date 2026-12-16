import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from './app-config';
import { BackendVersion, CatalogFilters, RoomType } from './models';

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

  getRoomTypes(filters: CatalogFilters = {}): Observable<RoomType[]> {
    return this.http.get<RoomType[]>(this.url('/catalog/room-types'), {
      params: this.params({ ...filters }),
    });
  }

  getBackendVersion(): Observable<BackendVersion> {
    return this.http.get<BackendVersion>(this.url('/version'));
  }
}

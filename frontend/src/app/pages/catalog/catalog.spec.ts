import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RoomType } from '../../core/models';
import { Catalog } from './catalog';

const room = (id: number, name: string): RoomType => ({
  id, name, description: 'd', capacity: 2, baseRate: 280000, amenities: [], images: [], stay: null,
});
const URL = '/api/catalog/room-types';

describe('Catalog', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function open() {
    const fixture = TestBed.createComponent(Catalog);
    fixture.detectChanges();
    return fixture;
  }
  const flushAll = (body: object, opts?: { status: number; statusText: string }) =>
    http.match((r) => r.url === URL).forEach((r) => r.flush(body, opts));

  it('muestra cargando y luego una tarjeta por tipo de habitación', () => {
    const fixture = open();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Buscando habitaciones');
    flushAll([room(1, 'Estándar'), room(2, 'Suite')]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-room-card').length).toBe(2);
    expect(el.textContent).toContain('2 tipos de habitación');
  });

  it('muestra el estado vacío cuando no hay resultados', () => {
    const fixture = open();
    flushAll([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay habitaciones con esos filtros');
  });

  it('muestra el error del backend y permite reintentar', () => {
    const fixture = open();
    flushAll({ message: 'checkIn inválido' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('checkIn inválido');
    (el.querySelector('.estado button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(http.match((r) => r.url === URL).length).toBeGreaterThan(0);
  });
});

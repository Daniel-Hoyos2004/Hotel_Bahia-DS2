import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../core/app-config';
import { ApiService } from '../core/api.service';
import { Reception } from './reception';
import { Supplies } from './supplies';
import { CalendarPage } from './calendar';
describe('Operaciones', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiUrl: '/api' } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('pide el PDF como blob', () => {
    TestBed.inject(ApiService).pdf(8).subscribe();
    const req = http.expectOne('/api/reception/reservations/8/account.pdf');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob());
  });
  it('envía el producto del minibar y bloquea doble envío', () => {
    const page = TestBed.createComponent(Reception).componentInstance;
    http.expectOne('/api/reservations').flush([]);
    page.product = 9;
    page.quantity = 2;
    page.open(7, 'consumptions');
    page.open(7, 'consumptions');
    const req = http.expectOne('/api/reception/reservations/7/consumptions');
    expect(req.request.body).toEqual({ supplyItemId: 9, quantity: 2 });
    req.flush({ message: 'Sin stock' }, { status: 409, statusText: 'Conflict' });
    expect(page.error()).toBe('Sin stock');
  });
  it('repone el registro y actualiza alertas', () => {
    const page = TestBed.createComponent(Supplies).componentInstance;
    function refresh() {
      http.expectOne('/api/rooms').flush([]);
      http.expectOne('/api/supplies/alerts').flush([]);
    }
    refresh();
    page.save(5, 4);
    const req = http.expectOne('/api/supplies/5');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ quantity: 4 });
    req.flush({});
    refresh();
  });
  it('consulta mes en formato ISO', () => {
    const page = TestBed.createComponent(CalendarPage).componentInstance;
    http
      .expectOne('/api/availability/calendar?month=' + page.month)
      .flush({ rooms: [], days: [], summary: [] });
    expect(page.data()?.rooms).toEqual([]);
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { APP_CONFIG } from './app-config';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: { apiUrl: 'https://api.test', version: '0.0.0', commit: 'abc' } },
      ],
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa la URL configurada y envía solo los filtros con valor', () => {
    api.getRoomTypes({ checkIn: '2027-02-10', checkOut: '2027-02-12', guests: 2, minPrice: null, roomTypeId: undefined }).subscribe();
    const req = http.expectOne((r) => r.url === 'https://api.test/catalog/room-types');
    expect(req.request.params.get('checkIn')).toBe('2027-02-10');
    expect(req.request.params.get('guests')).toBe('2');
    expect(req.request.params.has('minPrice')).toBe(false);
    expect(req.request.params.has('roomTypeId')).toBe(false);
    req.flush([]);
  });

  it('consulta la versión del backend', () => {
    let result: unknown;
    api.getBackendVersion().subscribe((v) => (result = v));
    http.expectOne('https://api.test/version').flush({ version: '1.0.0', commit: 'def' });
    expect(result).toEqual({ version: '1.0.0', commit: 'def' });
  });
});

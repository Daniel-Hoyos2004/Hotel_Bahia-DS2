import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { APP_CONFIG } from '../core/app-config';
import { Session } from '../core/session';
import { Inventory, splitList } from './inventory';
import { scale } from './dashboard';
describe('Inventario y métricas', () => {
  it('normaliza imágenes y amenidades', () =>
    expect(splitList(' Wifi \n\n Aire ')).toEqual(['Wifi', 'Aire']));
  it('calcula escalas sin dividir por cero', () => {
    expect(scale([])).toBe(1);
    expect(scale([0, 0])).toBe(1);
    expect(scale([200, 300])).toBe(300);
  });
  for (const admin of [true, false]) {
    it('limita los campos editables con admin=' + admin, () => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: APP_CONFIG, useValue: { apiUrl: '/api' } },
          { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
          { provide: Session, useValue: { admin: () => admin } },
        ],
      });
      const http = TestBed.inject(HttpTestingController),
        page = TestBed.createComponent(Inventory).componentInstance;
      function refresh() {
        http.expectOne('/api/rooms').flush([]);
        if (admin) http.expectOne('/api/room-types').flush([]);
      }
      refresh();
      page.id = 3;
      page.room = { number: '101', floor: 1, roomTypeId: 2, status: 'CLEANING' };
      page.save();
      const req = http.expectOne('/api/rooms/3');
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(admin ? page.room : { status: 'CLEANING' });
      req.flush({});
      refresh();
      http.verify();
    });
  }
});

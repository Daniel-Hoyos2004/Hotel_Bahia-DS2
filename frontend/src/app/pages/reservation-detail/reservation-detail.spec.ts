import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Reservation } from '../../core/models';
import { ReservationDetail } from './reservation-detail';

const reservation = (over: Partial<Reservation> = {}): Reservation => ({
  id: 7, code: 'HB-ABC1234567', roomId: 11, checkIn: '2099-02-10', checkOut: '2099-02-12', guests: 2,
  status: 'PENDING', totalAmount: 400000, cancellationFee: 0, guestName: 'Ana Pérez', guestEmail: 'ana@correo.com',
  createdAt: '2099-01-01T00:00:00Z', cancelledAt: null,
  room: {
    id: 11, number: '101', floor: 1, status: 'AVAILABLE', roomTypeId: 1,
    roomType: { id: 1, name: 'Estándar', description: '', capacity: 2, baseRate: 200000, amenities: [], images: [] },
  },
  ...over,
});
const URL_CODE = '/api/reservations/code/HB-ABC1234567';

describe('ReservationDetail', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ code: 'HB-ABC1234567' })) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function open(r: Reservation = reservation()) {
    const fixture = TestBed.createComponent(ReservationDetail);
    fixture.detectChanges();
    http.expectOne(URL_CODE).flush(r);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }
  const button = (el: HTMLElement, text: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

  it('muestra código, estado, total y la política de cancelación', () => {
    const { el } = open();
    expect(el.textContent).toContain('HB-ABC1234567');
    expect(el.textContent).toContain('Pendiente');
    expect(el.textContent?.replace(/\s/g, ' ')).toContain('$ 400.000');
    expect(el.textContent).toContain('48 horas antes de las 15:00');
  });

  it('confirma una reserva pendiente con PATCH y actualiza el estado', () => {
    const { fixture, el } = open();
    button(el, 'Confirmar reserva').click();
    const req = http.expectOne('/api/reservations/7/confirm');
    expect(req.request.method).toBe('PATCH');
    req.flush(reservation({ status: 'CONFIRMED' }));
    fixture.detectChanges();
    expect(el.textContent).toContain('Confirmada');
    expect(button(el, 'Confirmar reserva')).toBeUndefined();
  });

  it('pide confirmación antes de cancelar y muestra el cargo devuelto por el backend', () => {
    const { fixture, el } = open(reservation({ status: 'CONFIRMED' }));
    button(el, 'Cancelar reserva').click();
    fixture.detectChanges();
    http.expectNone('/api/reservations/7/cancel');
    expect(el.textContent).toContain('¿Seguro que quieres cancelar?');
    button(el, 'Sí, cancelar reserva').click();
    http.expectOne('/api/reservations/7/cancel').flush(reservation({ status: 'CANCELLED', cancellationFee: 200000 }));
    fixture.detectChanges();
    expect(el.textContent).toContain('Cancelada');
    expect(el.textContent?.replace(/\s/g, ' ')).toContain('$ 200.000 (primera noche)');
    expect(el.textContent).not.toContain('Sí, cancelar reserva');
  });

  it('muestra el error del backend si la acción falla', () => {
    const { fixture, el } = open();
    button(el, 'Confirmar reserva').click();
    http.expectOne('/api/reservations/7/confirm').flush(
      { message: 'Solo se puede confirmar una reserva pendiente' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Solo se puede confirmar una reserva pendiente');
  });

  it('muestra un error claro si el código no existe', () => {
    const fixture = TestBed.createComponent(ReservationDetail);
    fixture.detectChanges();
    http.expectOne(URL_CODE).flush({ message: 'No existe la reserva con código HB-ABC1234567' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No existe la reserva con código');
  });
});

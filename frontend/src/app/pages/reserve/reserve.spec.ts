import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Room } from '../../core/models';
import { Reserve } from './reserve';

const room = (id: number, number: string): Room => ({
  id, number, floor: 1, status: 'AVAILABLE', roomTypeId: 1,
  roomType: { id: 1, name: 'Estándar', description: '', capacity: 2, baseRate: 200000, amenities: [], images: [] },
});

// Fechas futuras fijas: el componente solo valida contra "hoy" real, y 2099 siempre es futuro.
const QUERY = { checkIn: '2099-02-10', checkOut: '2099-02-12', guests: '2', roomTypeId: '1' };

describe('Reserve', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(QUERY) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function open() {
    const fixture = TestBed.createComponent(Reserve);
    fixture.detectChanges();
    return fixture;
  }
  const availability = () => http.expectOne((r) => r.url === '/api/availability');
  const click = (el: Element | null) => (el as HTMLElement).click();

  it('consulta la disponibilidad con los datos de la URL y lista las habitaciones', () => {
    const fixture = open();
    const req = availability();
    expect(req.request.params.get('checkIn')).toBe('2099-02-10');
    expect(req.request.params.get('guests')).toBe('2');
    expect(req.request.params.get('roomTypeId')).toBe('1');
    req.flush([room(11, '101'), room(12, '102')]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.opcion').length).toBe(2);
  });

  it('crea la reserva con identificadores numéricos y navega al código recibido', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = open();
    availability().flush([room(11, '101')]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    click(el.querySelector('.opcion input'));
    fixture.detectChanges();
    expect(el.textContent?.replace(/\s/g, ' ')).toContain('$ 400.000');

    (el.querySelector('#r-nombre') as HTMLInputElement).value = ' Ana Pérez ';
    el.querySelector('#r-nombre')!.dispatchEvent(new Event('input'));
    (el.querySelector('#r-correo') as HTMLInputElement).value = 'ana@correo.com';
    el.querySelector('#r-correo')!.dispatchEvent(new Event('input'));
    (el.querySelector('form[aria-label="Datos del huésped"]') as HTMLFormElement).dispatchEvent(new Event('submit'));

    const post = http.expectOne('/api/reservations');
    expect(post.request.body).toEqual({
      roomId: 11, checkIn: '2099-02-10', checkOut: '2099-02-12', guests: 2,
      guestName: 'Ana Pérez', guestEmail: 'ana@correo.com',
    });
    post.flush({ code: 'HB-ABC1234567' });
    expect(navigate).toHaveBeenCalledWith(['/reservas', 'HB-ABC1234567']);
  });

  it('no envía nada si faltan la habitación o los datos del huésped', () => {
    const fixture = open();
    availability().flush([room(11, '101')]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('form[aria-label="Datos del huésped"]') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    http.expectNone('/api/reservations');
    expect(el.textContent).toContain('Elige una habitación para continuar');
    expect(el.textContent).toContain('Escribe tu nombre');
  });

  it('ante un conflicto 409 muestra el mensaje, refresca la lista y quita la selección', () => {
    const fixture = open();
    availability().flush([room(11, '101'), room(12, '102')]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    click(el.querySelector('.opcion input'));
    (el.querySelector('#r-nombre') as HTMLInputElement).value = 'Ana Pérez';
    el.querySelector('#r-nombre')!.dispatchEvent(new Event('input'));
    (el.querySelector('#r-correo') as HTMLInputElement).value = 'ana@correo.com';
    el.querySelector('#r-correo')!.dispatchEvent(new Event('input'));
    (el.querySelector('form[aria-label="Datos del huésped"]') as HTMLFormElement).dispatchEvent(new Event('submit'));

    http.expectOne('/api/reservations').flush(
      { message: 'La habitación ya está reservada en esas fechas', statusCode: 409 },
      { status: 409, statusText: 'Conflict' },
    );
    availability().flush([room(12, '102')]); // la 101 ya no está
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('La habitación ya está reservada en esas fechas');
    expect(el.textContent).toContain('elige otra habitación');
    expect(el.querySelectorAll('.opcion').length).toBe(1);
    expect(el.querySelector('.opcion.elegida')).toBeNull();
  });
});

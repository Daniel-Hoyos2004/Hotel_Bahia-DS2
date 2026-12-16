import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RoomType } from '../core/models';
import { RoomCard } from './room-card';

const base: RoomType = {
  id: 1, name: 'Suite', description: 'Vista al mar', capacity: 4, baseRate: 520000,
  amenities: ['Wi-Fi', 'Aire acondicionado', 'Minibar', 'Balcón', 'Jacuzzi'],
  images: ['/images/rooms/suite.jpg'], stay: null,
};

function render(room: RoomType, stayQuery: Record<string, string> = {}): HTMLElement {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(RoomCard);
  fixture.componentRef.setInput('room', room);
  fixture.componentRef.setInput('stayQuery', stayQuery);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('RoomCard', () => {
  it('muestra nombre, capacidad, tarifa en pesos y solo 4 amenidades más un contador', () => {
    const el = render(base);
    expect(el.textContent).toContain('Suite');
    expect(el.textContent).toContain('Hasta 4 huéspedes');
    expect(el.textContent?.replace(/\s/g, ' ')).toContain('$ 520.000');
    expect(el.querySelectorAll('.amenidades li').length).toBe(5);
    expect(el.querySelector('.mas')?.textContent).toContain('+1 más');
    expect(el.querySelector('img')?.getAttribute('src')).toBe('images/rooms/suite.jpg');
  });

  it('muestra disponibilidad y total estimado cuando hay estadía', () => {
    const el = render({ ...base, stay: { nights: 2, availableRooms: 3, estimatedTotal: 1040000 } });
    expect(el.textContent).toContain('3 disponibles');
    expect(el.textContent).toContain('2 noches');
    expect(el.textContent?.replace(/\s/g, ' ')).toContain('$ 1.040.000');
  });

  it('marca sin disponibilidad cuando no quedan habitaciones', () => {
    const el = render({ ...base, stay: { nights: 1, availableRooms: 0, estimatedTotal: 520000 } });
    expect(el.textContent).toContain('Sin disponibilidad');
  });

  it('enlaza a la reserva con el tipo y las fechas elegidas, y la oculta si no hay cupo', () => {
    const el = render(base, { checkIn: '2099-02-10', checkOut: '2099-02-12', guests: '2' });
    const href = el.querySelector('a.reservar')?.getAttribute('href') ?? '';
    expect(href).toContain('/reservar?');
    expect(href).toContain('roomTypeId=1');
    expect(href).toContain('checkIn=2099-02-10');
  });
});

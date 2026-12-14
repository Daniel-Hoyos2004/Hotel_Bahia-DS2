import { calculateTotal, nightRate } from './pricing.js';

const seasons = [{ startDate: '2026-12-15', endDate: '2027-01-15', surchargePercent: 20 }];

describe('pricing', () => {
  it('nightRate cobra la tarifa base fuera de temporada alta', () => {
    expect(nightRate('2026-11-30', 100000, seasons)).toBe(100000);
  });

  it('nightRate aplica el recargo dentro de la temporada, extremos incluidos', () => {
    expect(nightRate('2026-12-20', 100000, seasons)).toBe(120000);
    expect(nightRate('2026-12-15', 100000, seasons)).toBe(120000);
    expect(nightRate('2027-01-15', 100000, seasons)).toBe(120000);
  });

  it('nightRate usa el mayor recargo si hay temporadas superpuestas', () => {
    const overlapping = [
      ...seasons,
      { startDate: '2026-12-20', endDate: '2026-12-25', surchargePercent: 35 },
    ];
    expect(nightRate('2026-12-22', 100000, overlapping)).toBe(135000);
  });

  it('calculateTotal suma noche por noche (una fuera y una dentro de temporada)', () => {
    // Noches: 14 dic (normal) y 15 dic (temporada alta)
    expect(calculateTotal('2026-12-14', '2026-12-16', 100000, seasons)).toBe(220000);
  });

  it('calculateTotal sin temporadas es noches por tarifa', () => {
    expect(calculateTotal('2027-02-10', '2027-02-13', 100000, [])).toBe(300000);
  });
});
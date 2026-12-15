import {
  isFreeCancellation,
  isValidIsoDate,
  isValidMonth,
  listMonthDays,
  listNights,
  nightsBetween,
  todayInColombia,
} from './dates.js';

describe('dates', () => {
  it('isValidIsoDate acepta fechas reales y rechaza el resto', () => {
    expect(isValidIsoDate('2027-02-10')).toBe(true);
    expect(isValidIsoDate('2027-02-31')).toBe(false);
    expect(isValidIsoDate('10/02/2027')).toBe(false);
    expect(isValidIsoDate('2027-2-1')).toBe(false);
  });

  it('isValidMonth acepta AAAA-MM con mes entre 01 y 12', () => {
    expect(isValidMonth('2027-02')).toBe(true);
    expect(isValidMonth('2027-12')).toBe(true);
    expect(isValidMonth('2027-13')).toBe(false);
    expect(isValidMonth('2027-00')).toBe(false);
    expect(isValidMonth('2027-2')).toBe(false);
  });

  it('nightsBetween cuenta las noches entre entrada y salida', () => {
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('listNights incluye la entrada y excluye la salida', () => {
    expect(listNights('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
  });

  it('listMonthDays devuelve todos los días del mes, también en bisiesto', () => {
    const february = listMonthDays('2027-02');
    expect(february).toHaveLength(28);
    expect(february[0]).toBe('2027-02-01');
    expect(february[27]).toBe('2027-02-28');
    expect(listMonthDays('2028-02')).toHaveLength(29);
    expect(listMonthDays('2027-12')).toHaveLength(31);
  });

  it('todayInColombia usa la hora de Colombia (UTC-5)', () => {
    expect(todayInColombia(new Date('2026-12-15T03:00:00Z'))).toBe('2026-12-14');
    expect(todayInColombia(new Date('2026-12-15T06:00:00Z'))).toBe('2026-12-15');
  });

  it('isFreeCancellation es gratis hasta 48 h antes de las 15:00 de la entrada', () => {
    // El límite es el 18 de diciembre a las 15:00 para una entrada el 20
    expect(isFreeCancellation('2026-12-20', new Date('2026-12-18T14:59:00-05:00'))).toBe(true);
    expect(isFreeCancellation('2026-12-20', new Date('2026-12-18T15:01:00-05:00'))).toBe(false);
  });
});
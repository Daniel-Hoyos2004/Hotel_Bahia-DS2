import { formatDate, nightsBetween, todayIso, toIsoDate, validateStay } from './dates';

describe('dates', () => {
  it('formatea la fecha local como AAAA-MM-DD', () => {
    expect(toIsoDate(new Date(2027, 0, 5))).toBe('2027-01-05');
  });

  it('acepta una estadía válida y también la ausencia de fechas', () => {
    expect(validateStay('2027-02-10', '2027-02-12', '2027-01-01')).toBeNull();
    expect(validateStay('', '', '2027-01-01')).toBeNull();
  });

  it('rechaza entrada en el pasado, salida no posterior y fechas incompletas', () => {
    expect(validateStay('2026-12-31', '2027-01-02', '2027-01-01')).toMatch(/pasado/);
    expect(validateStay('2027-02-10', '2027-02-10', '2027-01-01')).toMatch(/posterior/);
    expect(validateStay('2027-02-10', '', '2027-01-01')).toMatch(/entrada y la de salida/);
  });

  it('calcula "hoy" en hora de Colombia, como el backend', () => {
    // 02:00 UTC del 11 de enero todavía es 21:00 del 10 de enero en Colombia
    expect(todayIso(new Date('2027-01-11T02:00:00Z'))).toBe('2027-01-10');
    expect(todayIso(new Date('2027-01-11T06:00:00Z'))).toBe('2027-01-11');
  });

  it('cuenta noches y formatea fechas sin desfase de zona horaria', () => {
    expect(nightsBetween('2027-02-10', '2027-02-13')).toBe(3);
    expect(formatDate('2027-02-10')).toContain('10 de febrero de 2027');
  });
});

import { freeCancellationDeadline, isFreeCancellation } from './cancellation';

describe('cancellation', () => {
  // Entrada 2027-02-10 a las 15:00 (Colombia, UTC-5) = 20:00 UTC; el plazo vence 2 días antes.
  it('el plazo gratuito vence 48 horas antes de las 15:00 del día de entrada', () => {
    expect(freeCancellationDeadline('2027-02-10').toISOString()).toBe('2027-02-08T20:00:00.000Z');
  });

  it('es gratis justo en el límite y deja de serlo un minuto después', () => {
    expect(isFreeCancellation('2027-02-10', new Date('2027-02-08T20:00:00.000Z'))).toBe(true);
    expect(isFreeCancellation('2027-02-10', new Date('2027-02-08T20:01:00.000Z'))).toBe(false);
  });
});

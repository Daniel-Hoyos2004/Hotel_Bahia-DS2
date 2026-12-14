import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, getPgErrorCode } from './pg-error.js';

describe('getPgErrorCode', () => {
  it('lee el código dentro de driverError (error envuelto por TypeORM)', () => {
    expect(getPgErrorCode({ driverError: { code: PG_UNIQUE_VIOLATION } })).toBe('23505');
  });

  it('lee el código directo si el error no viene envuelto', () => {
    expect(getPgErrorCode({ code: PG_FOREIGN_KEY_VIOLATION })).toBe('23503');
  });

  it('devuelve undefined si el valor no es un objeto', () => {
    expect(getPgErrorCode('error de texto')).toBeUndefined();
    expect(getPgErrorCode(null)).toBeUndefined();
  });

  it('devuelve undefined si el código no es texto', () => {
    expect(getPgErrorCode({ code: 500 })).toBeUndefined();
  });

  it('devuelve undefined si el objeto no trae código', () => {
    expect(getPgErrorCode({ message: 'sin código' })).toBeUndefined();
  });
});
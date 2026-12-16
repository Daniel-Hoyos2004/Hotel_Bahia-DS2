import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './http-error';

const fail = (status: number, body?: unknown) => new HttpErrorResponse({ status, error: body });

describe('errorMessage', () => {
  it('une los mensajes cuando el backend devuelve un arreglo', () => {
    const err = fail(400, { message: ['guests debe ser mayor a 0', 'checkIn inválido'], statusCode: 400 });
    expect(errorMessage(err)).toBe('guests debe ser mayor a 0. checkIn inválido');
  });

  it('usa el texto del backend en un 409', () => {
    expect(errorMessage(fail(409, { message: 'La habitación ya está reservada' }))).toBe('La habitación ya está reservada');
  });

  it('da mensajes propios para 0, 401 y 403', () => {
    expect(errorMessage(fail(0))).toMatch(/conexión/);
    expect(errorMessage(fail(401))).toMatch(/sesión/);
    expect(errorMessage(fail(403))).toMatch(/permisos/);
  });

  it('maneja errores que no son HTTP', () => {
    expect(errorMessage(new Error('x'))).toMatch(/inesperado/);
  });
});

import { HttpErrorResponse } from '@angular/common/http';

/** Convierte un error HTTP del backend en un texto claro para la persona usuaria. */
export function errorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) {
    return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }
  if (err.status === 0) {
    return 'No hay conexión con el servidor. Revisa tu internet o inténtalo más tarde.';
  }
  // El backend responde { message: string | string[], error, statusCode }
  const raw = (err.error as { message?: string | string[] } | null)?.message;
  const detail = Array.isArray(raw) ? raw.join('. ') : raw;
  switch (err.status) {
    case 400:
      return detail ?? 'Los datos enviados no son válidos.';
    case 401:
      return 'Tu sesión no es válida o expiró. Inicia sesión de nuevo.';
    case 403:
      return 'No tienes permisos para realizar esta acción.';
    case 409:
      return detail ?? 'Hay un conflicto con otra reserva. Elige otra habitación o fechas.';
    default:
      return detail ?? 'El servidor tuvo un problema. Inténtalo de nuevo más tarde.';
  }
}

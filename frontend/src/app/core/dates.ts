/** Fecha local en formato AAAA-MM-DD (no usa UTC para evitar desfases de un día). */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const COLOMBIA_OFFSET_MS = -5 * 60 * 60 * 1000; // UTC-5, igual que el backend

/** "Hoy" en Colombia, como lo calcula el backend, sin depender de la zona del navegador. */
export function todayIso(now: Date = new Date()): string {
  return new Date(now.getTime() + COLOMBIA_OFFSET_MS).toISOString().slice(0, 10);
}

function parseUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((parseUtc(checkOut).getTime() - parseUtc(checkIn).getTime()) / 86_400_000);
}

const longDate = new Intl.DateTimeFormat('es-CO', { dateStyle: 'full', timeZone: 'UTC' });

/** "2027-02-10" -> "miércoles, 10 de febrero de 2027" (sin desfase por zona horaria). */
export function formatDate(date: string): string {
  return longDate.format(parseUtc(date));
}

/** Valida la estadía con las mismas reglas del backend. Devuelve el error o null. */
export function validateStay(checkIn: string, checkOut: string, today: string = todayIso()): string | null {
  if (!checkIn && !checkOut) return null;
  if (!checkIn || !checkOut) return 'Indica la fecha de entrada y la de salida.';
  if (checkIn < today) return 'La fecha de entrada no puede estar en el pasado.';
  if (checkOut <= checkIn) return 'La salida debe ser posterior a la entrada.';
  return null;
}

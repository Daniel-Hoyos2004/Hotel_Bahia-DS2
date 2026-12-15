const MS_PER_DAY = 24 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const COLOMBIA_OFFSET_MS = -5 * 60 * 60 * 1000; // UTC-5
const CHECK_IN_TIME = '15:00:00'; // hora de entrada del hotel
const FREE_CANCELLATION_MS = 48 * 60 * 60 * 1000;

function parseUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

// Formato AAAA-MM-DD y que sea una fecha real (rechaza 2027-02-31)
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) {
    return false;
  }
  const parsed = parseUtc(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

// Formato AAAA-MM con mes entre 01 y 12
export function isValidMonth(value: string): boolean {
  return ISO_MONTH.test(value);
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((parseUtc(checkOut).getTime() - parseUtc(checkIn).getTime()) / MS_PER_DAY);
}

// Lista las noches de la estadía: entrada incluida, salida excluida
export function listNights(checkIn: string, checkOut: string): string[] {
  const start = parseUtc(checkIn).getTime();
  const nights: string[] = [];
  for (let i = 0; i < nightsBetween(checkIn, checkOut); i++) {
    nights.push(new Date(start + i * MS_PER_DAY).toISOString().slice(0, 10));
  }
  return nights;
}

// Lista todos los días de un mes (AAAA-MM), del 1 al último
export function listMonthDays(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number);
  // Día 0 del mes siguiente = último día de este mes
  const totalDays = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return Array.from(
    { length: totalDays },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  );
}

// Fecha de hoy en Colombia, sin depender de la zona horaria del servidor
export function todayInColombia(now: Date = new Date()): string {
  return new Date(now.getTime() + COLOMBIA_OFFSET_MS).toISOString().slice(0, 10);
}

// Cancelación sin cargo: hasta 48 horas antes de la hora de entrada
export function isFreeCancellation(checkIn: string, now: Date): boolean {
  const checkInMoment = new Date(`${checkIn}T${CHECK_IN_TIME}-05:00`);
  return checkInMoment.getTime() - now.getTime() >= FREE_CANCELLATION_MS;
}
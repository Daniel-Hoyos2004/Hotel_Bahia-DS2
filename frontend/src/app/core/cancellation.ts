// Política: cancelación gratuita hasta 48 horas antes de las 15:00 (hora de Colombia)
// del día de entrada; después se cobra la primera noche. El backend es quien decide
// el cargo real; esto solo lo anticipa en pantalla.
const FREE_CANCELLATION_MS = 48 * 60 * 60 * 1000;

export function checkInMoment(checkIn: string): Date {
  return new Date(`${checkIn}T15:00:00-05:00`);
}

export function freeCancellationDeadline(checkIn: string): Date {
  return new Date(checkInMoment(checkIn).getTime() - FREE_CANCELLATION_MS);
}

export function isFreeCancellation(checkIn: string, now: Date = new Date()): boolean {
  return checkInMoment(checkIn).getTime() - now.getTime() >= FREE_CANCELLATION_MS;
}

const deadlineFormat = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

export function formatDeadline(checkIn: string): string {
  return deadlineFormat.format(freeCancellationDeadline(checkIn));
}

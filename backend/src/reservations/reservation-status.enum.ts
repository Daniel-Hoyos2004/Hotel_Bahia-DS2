export enum ReservationStatus {
  PENDING = 'PENDING', // Pendiente
  CONFIRMED = 'CONFIRMED', // Confirmada
  IN_PROGRESS = 'IN_PROGRESS', // En curso
  COMPLETED = 'COMPLETED', // Finalizada
  CANCELLED = 'CANCELLED', // Cancelada
}

// Estados que ocupan la habitación. Debe coincidir con la restricción
// ex_reservations_no_overlap de la migración create-reservations.
export const BLOCKING_STATUSES: ReservationStatus[] = [
  ReservationStatus.PENDING,
  ReservationStatus.CONFIRMED,
  ReservationStatus.IN_PROGRESS,
];
import { ReservationStatus } from './models';

export const RESERVATION_STATUS_LABEL: Record<ReservationStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Finalizada',
  CANCELLED: 'Cancelada',
};

export const RESERVATION_STATUS_CLASS: Record<ReservationStatus, string> = {
  PENDING: 'etiqueta-aviso',
  CONFIRMED: 'etiqueta-ok',
  IN_PROGRESS: 'etiqueta-info',
  COMPLETED: 'etiqueta-neutro',
  CANCELLED: 'etiqueta-error',
};

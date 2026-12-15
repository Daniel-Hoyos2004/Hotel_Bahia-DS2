import type { ReservationStatus } from '../reservations/reservation-status.enum.js';
import type { RoomStatus } from '../rooms/room-status.enum.js';

// Una reserva que ocupa una habitación en un día del calendario
export interface CalendarCell {
  reservationId: number;
  code: string;
  status: ReservationStatus;
  guestName: string;
}

export interface CalendarRoom {
  roomId: number;
  number: string;
  floor: number;
  roomType: string;
  roomStatus: RoomStatus;
  // Una posición por cada día del mes: null si está libre
  occupancy: Array<CalendarCell | null>;
}

export interface CalendarDaySummary {
  date: string;
  occupiedRooms: number;
  totalRooms: number;
}

export interface MonthlyCalendar {
  month: string;
  days: string[];
  rooms: CalendarRoom[];
  summary: CalendarDaySummary[];
}
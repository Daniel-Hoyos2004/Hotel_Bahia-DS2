import { IsEnum, IsOptional } from 'class-validator';
import { ReservationStatus } from '../reservation-status.enum.js';

// Filtro opcional: GET /reservations?status=CONFIRMED
export class ListReservationsQueryDto {
  @IsOptional()
  @IsEnum(ReservationStatus)
  status?: ReservationStatus;
}
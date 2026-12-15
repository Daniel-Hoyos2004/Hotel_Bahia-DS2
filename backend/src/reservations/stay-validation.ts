import { BadRequestException } from '@nestjs/common';
import { isValidIsoDate, todayInColombia } from './dates.js';

// Reglas de fechas comunes a reservar y a consultar disponibilidad
export function assertValidStay(checkIn: string, checkOut: string, now: Date): void {
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
    throw new BadRequestException('Las fechas deben ser válidas y tener formato AAAA-MM-DD');
  }
  if (checkOut <= checkIn) {
    throw new BadRequestException('La fecha de salida debe ser posterior a la de entrada');
  }
  if (checkIn < todayInColombia(now)) {
    throw new BadRequestException('La fecha de entrada no puede estar en el pasado');
  }
}
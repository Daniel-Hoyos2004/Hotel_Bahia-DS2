import { listNights } from './dates.js';

export interface SeasonRange {
  startDate: string;
  endDate: string;
  surchargePercent: number;
}

// Precio de una noche: tarifa base, más el recargo si cae en temporada alta.
// Si la noche cae en varias temporadas, se aplica el mayor recargo.
export function nightRate(night: string, baseRate: number, seasons: SeasonRange[]): number {
  const surcharges = seasons
    .filter((season) => night >= season.startDate && night <= season.endDate)
    .map((season) => season.surchargePercent);
  const surcharge = surcharges.length > 0 ? Math.max(...surcharges) : 0;
  return Math.round(baseRate * (1 + surcharge / 100));
}

// Total de la estadía = suma del precio de cada noche
export function calculateTotal(
  checkIn: string,
  checkOut: string,
  baseRate: number,
  seasons: SeasonRange[],
): number {
  return listNights(checkIn, checkOut).reduce(
    (sum, night) => sum + nightRate(night, baseRate, seasons),
    0,
  );
}
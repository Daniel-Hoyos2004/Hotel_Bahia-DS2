import type { RoomType } from '../room-types/room-type.entity.js';

// Datos de la estadía pedida; solo existen cuando la consulta trae fechas
export interface StayInfo {
  nights: number;
  availableRooms: number;
  estimatedTotal: number;
}

export type CatalogItem = RoomType & { stay: StayInfo | null };
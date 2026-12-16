// Tipos del contrato de la API. Los identificadores son numéricos (verificado en backend/src).

export interface StayInfo {
  nights: number;
  availableRooms: number;
  estimatedTotal: number;
}

export interface RoomType {
  id: number;
  name: string;
  description: string;
  capacity: number;
  baseRate: number;
  amenities: string[];
  images: string[];
  /** Solo existe (no es null) cuando la consulta incluye fechas. */
  stay: StayInfo | null;
}

export interface CatalogFilters {
  checkIn?: string;
  checkOut?: string;
  guests?: number | null;
  roomTypeId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
}

export interface BackendVersion {
  version: string;
  commit: string;
}

export interface ApiError {
  statusCode: number;
  error?: string;
  message: string | string[];
}

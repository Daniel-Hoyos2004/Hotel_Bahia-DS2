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

// ---- Habitaciones y reservas ----

export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'MAINTENANCE';
export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

/** Habitación física, como la devuelve GET /availability (incluye su tipo). */
export interface Room {
  id: number;
  number: string;
  floor: number;
  status: RoomStatus;
  roomTypeId: number;
  roomType: Omit<RoomType, 'stay'>;
}

export interface AvailabilityQuery {
  checkIn: string;
  checkOut: string;
  guests?: number | null;
  roomTypeId?: number | null;
}

export interface CreateReservationRequest {
  roomId: number;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
}

export interface Reservation {
  id: number;
  code: string;
  roomId: number;
  room: Room;
  checkIn: string;
  checkOut: string;
  guests: number;
  status: ReservationStatus;
  /** Pesos colombianos; el backend ya incluye recargos de temporada alta. */
  totalAmount: number;
  cancellationFee: number;
  guestName: string;
  guestEmail: string;
  createdAt: string;
  cancelledAt: string | null;
}

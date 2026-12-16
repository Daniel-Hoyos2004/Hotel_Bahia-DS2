import { ReservationStatus } from '../core/models';
export interface Calendar {
  month: string;
  days: string[];
  rooms: {
    roomId: number;
    number: string;
    roomType: string;
    occupancy: ({
      reservationId: number;
      code: string;
      status: ReservationStatus;
      guestName: string;
    } | null)[];
  }[];
  summary: { date: string; occupiedRooms: number; totalRooms: number }[];
}
export interface Stock {
  id: number;
  name: string;
  category: 'TOWEL' | 'KIT' | 'MINIBAR';
  quantity: number;
  minQuantity: number;
}
export interface Supply extends Stock {
  supplyItemId: number;
  unitPrice: number | null;
}
export interface Alert extends Stock {
  roomId: number;
  roomNumber: string;
}
export interface Account {
  reservationId: number;
  code: string;
  guestName: string;
  nights: number;
  lodgingTotal: number;
  charges: {
    id: number;
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
  chargesTotal: number;
  grandTotal: number;
}

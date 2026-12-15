import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AvailabilityService } from '../availability/availability.service.js';
import { nightsBetween } from '../reservations/dates.js';
import { calculateTotal } from '../reservations/pricing.js';
import { Season } from '../reservations/season.entity.js';
import { RoomType } from '../room-types/room-type.entity.js';
import type { CatalogItem } from './catalog.types.js';
import { CatalogQueryDto } from './dto/catalog-query.dto.js';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Season)
    private readonly seasonRepository: Repository<Season>,
    private readonly availability: AvailabilityService,
  ) {}

  async findRoomTypes(query: CatalogQueryDto, now: Date = new Date()): Promise<CatalogItem[]> {
    const { checkIn, checkOut, guests, roomTypeId, minPrice, maxPrice } = query;

    if ((checkIn === undefined) !== (checkOut === undefined)) {
      throw new BadRequestException('Debes enviar checkIn y checkOut juntos');
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestException('minPrice no puede ser mayor que maxPrice');
    }

    // Filtros por tipo, huéspedes y precio (tarifa base por noche)
    const allTypes = await this.roomTypeRepository.find({ order: { id: 'ASC' } });
    const roomTypes = allTypes.filter(
      (type) =>
        (roomTypeId === undefined || type.id === roomTypeId) &&
        (guests === undefined || type.capacity >= guests) &&
        (minPrice === undefined || type.baseRate >= minPrice) &&
        (maxPrice === undefined || type.baseRate <= maxPrice),
    );

    // Sin fechas: catálogo simple
    if (checkIn === undefined || checkOut === undefined) {
      return roomTypes.map((type) => ({ ...type, stay: null }));
    }

    // Con fechas: solo tipos con al menos una habitación libre, con total estimado
    const availableRooms = await this.availability.findAvailableRooms(
      { checkIn, checkOut, guests, roomTypeId },
      now,
    );
    const seasons = await this.seasonRepository.find();
    const nights = nightsBetween(checkIn, checkOut);

    const items: CatalogItem[] = [];
    for (const type of roomTypes) {
      const freeRooms = availableRooms.filter((room) => room.roomTypeId === type.id).length;
      if (freeRooms === 0) {
        continue;
      }
      items.push({
        ...type,
        stay: {
          nights,
          availableRooms: freeRooms,
          estimatedTotal: calculateTotal(checkIn, checkOut, type.baseRate, seasons),
        },
      });
    }
    return items;
  }
}
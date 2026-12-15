import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// GET /catalog/room-types?checkIn=...&checkOut=...&guests=2&roomTypeId=1&minPrice=100000&maxPrice=300000
// Todos los filtros son opcionales; checkIn y checkOut van juntos.
export class CatalogQueryDto {
  @IsOptional()
  @Matches(ISO_DATE, { message: 'checkIn debe tener formato AAAA-MM-DD' })
  checkIn?: string;

  @IsOptional()
  @Matches(ISO_DATE, { message: 'checkOut debe tener formato AAAA-MM-DD' })
  checkOut?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  guests?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomTypeId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxPrice?: number;
}
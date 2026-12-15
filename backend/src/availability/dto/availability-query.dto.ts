import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// GET /availability?checkIn=2027-02-10&checkOut=2027-02-12&guests=2&roomTypeId=1
export class AvailabilityQueryDto {
  @Matches(ISO_DATE, { message: 'checkIn debe tener formato AAAA-MM-DD' })
  checkIn!: string;

  @Matches(ISO_DATE, { message: 'checkOut debe tener formato AAAA-MM-DD' })
  checkOut!: string;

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
}
import { IsEmail, IsInt, IsString, Length, Matches, Max, Min } from 'class-validator';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export class CreateReservationDto {
  @IsInt()
  @Min(1)
  roomId!: number;

  @Matches(ISO_DATE, { message: 'checkIn debe tener formato AAAA-MM-DD' })
  checkIn!: string;

  @Matches(ISO_DATE, { message: 'checkOut debe tener formato AAAA-MM-DD' })
  checkOut!: string;

  @IsInt()
  @Min(1)
  @Max(10)
  guests!: number;

  @IsString()
  @Length(2, 120)
  guestName!: string;

  @IsEmail()
  guestEmail!: string;
}
import { Matches } from 'class-validator';

// GET /availability/calendar?month=2027-02
export class CalendarQueryDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month debe tener formato AAAA-MM' })
  month!: string;
}
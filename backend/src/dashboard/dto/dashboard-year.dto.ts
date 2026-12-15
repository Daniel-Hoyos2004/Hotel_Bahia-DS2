import { IsInt, Max, Min } from 'class-validator';
import { Transform } from 'class-transformer';

export class DashboardYearDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(2000)
  @Max(2100)
  year!: number;
}

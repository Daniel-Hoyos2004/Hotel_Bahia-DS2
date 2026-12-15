import { IsDateString, IsOptional } from 'class-validator';

export class DashboardDateDto {
  @IsOptional()
  @IsDateString()
  date?: string;
}

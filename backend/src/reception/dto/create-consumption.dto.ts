import { IsInt, Min } from 'class-validator';

export class CreateConsumptionDto {
  @IsInt()
  @Min(1)
  supplyItemId!: number;

  @IsInt()
  @Min(1)
  quantity!: number;
}

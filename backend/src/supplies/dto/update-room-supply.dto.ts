import { IsInt, Min } from 'class-validator';

export class UpdateRoomSupplyDto {
  @IsInt()
  @Min(0)
  quantity!: number;
}

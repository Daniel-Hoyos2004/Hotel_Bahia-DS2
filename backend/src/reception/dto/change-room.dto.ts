import { IsInt, Min } from 'class-validator';

export class ChangeRoomDto {
  @IsInt()
  @Min(1)
  newRoomId!: number;
}

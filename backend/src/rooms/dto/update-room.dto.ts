import { IsEnum, IsInt, IsOptional, IsString, Length, Min } from 'class-validator';
import { RoomStatus } from '../room-status.enum.js';

export class UpdateRoomDto {
  @IsOptional()
  @IsString()
  @Length(1, 10)
  number?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  floor?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  roomTypeId?: number;

  @IsOptional()
  @IsEnum(RoomStatus)
  status?: RoomStatus;
}
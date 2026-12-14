import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  getPgErrorCode,
} from '../common/pg-error.js';
import { CreateRoomTypeDto } from './dto/create-room-type.dto.js';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto.js';
import { RoomType } from './room-type.entity.js';

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectRepository(RoomType)
    private readonly repository: Repository<RoomType>,
  ) {}

  findAll(): Promise<RoomType[]> {
    return this.repository.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<RoomType> {
    const roomType = await this.repository.findOneBy({ id });
    if (!roomType) {
      throw new NotFoundException(`No existe el tipo de habitación ${id}`);
    }
    return roomType;
  }

  async create(dto: CreateRoomTypeDto): Promise<RoomType> {
    try {
      return await this.repository.save(this.repository.create(dto));
    } catch (error) {
      this.translateError(error);
    }
  }

  async update(id: number, dto: UpdateRoomTypeDto): Promise<RoomType> {
    const roomType = await this.findOne(id);
    Object.assign(roomType, dto);
    try {
      return await this.repository.save(roomType);
    } catch (error) {
      this.translateError(error);
    }
  }

  async remove(id: number): Promise<void> {
    const roomType = await this.findOne(id);
    try {
      await this.repository.remove(roomType);
    } catch (error) {
      this.translateError(error);
    }
  }

  // Convierte errores de PostgreSQL en respuestas HTTP comprensibles
  private translateError(error: unknown): never {
    const code = getPgErrorCode(error);
    if (code === PG_UNIQUE_VIOLATION) {
      throw new ConflictException('Ya existe un tipo de habitación con ese nombre');
    }
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      throw new ConflictException(
        'No se puede eliminar: hay habitaciones de este tipo',
      );
    }
    throw error;
  }
}
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type FindOptionsWhere } from 'typeorm';
import {
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
  getPgErrorCode,
} from '../common/pg-error.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { ListRoomsQueryDto } from './dto/list-rooms-query.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { Room } from './room.entity.js';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly repository: Repository<Room>,
  ) {}

  findAll(query: ListRoomsQueryDto = {}): Promise<Room[]> {
    // TypeORM 1.x rechaza valores undefined en where: solo agregamos filtros presentes
    const where: FindOptionsWhere<Room> = {};
    if (query.status !== undefined) {
      where.status = query.status;
    }
    if (query.roomTypeId !== undefined) {
      where.roomTypeId = query.roomTypeId;
    }
    return this.repository.find({
      where,
      relations: { roomType: true },
      order: { number: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Room> {
    const room = await this.repository.findOne({
      where: { id },
      relations: { roomType: true },
    });
    if (!room) {
      throw new NotFoundException(`No existe la habitación ${id}`);
    }
    return room;
  }

  async create(dto: CreateRoomDto): Promise<Room> {
    try {
      const saved = await this.repository.save(this.repository.create(dto));
      return await this.findOne(saved.id);
    } catch (error) {
      this.translateError(error);
    }
  }

  async update(id: number, dto: UpdateRoomDto): Promise<Room> {
    // Se carga sin la relación para que roomTypeId se guarde sin ambigüedad
    const room = await this.repository.findOneBy({ id });
    if (!room) {
      throw new NotFoundException(`No existe la habitación ${id}`);
    }
    Object.assign(room, dto);
    try {
      await this.repository.save(room);
      return await this.findOne(id);
    } catch (error) {
      this.translateError(error);
    }
  }

  async remove(id: number): Promise<void> {
    const room = await this.findOne(id);
    await this.repository.remove(room);
  }

  private translateError(error: unknown): never {
    const code = getPgErrorCode(error);
    if (code === PG_UNIQUE_VIOLATION) {
      throw new ConflictException('Ya existe una habitación con ese número');
    }
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      throw new BadRequestException('El tipo de habitación indicado no existe');
    }
    throw error;
  }
}
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AvailabilityModule } from '../availability/availability.module.js';
import { Season } from '../reservations/season.entity.js';
import { RoomType } from '../room-types/room-type.entity.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([RoomType, Season]), AvailabilityModule],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
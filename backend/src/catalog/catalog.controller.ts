import { Controller, Get, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import { CatalogQueryDto } from './dto/catalog-query.dto.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  @Get('room-types')
  findRoomTypes(@Query() query: CatalogQueryDto) {
    return this.service.findRoomTypes(query);
  }
}
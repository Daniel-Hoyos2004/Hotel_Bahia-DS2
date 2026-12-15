import { Controller, Get, Header } from '@nestjs/common';
import { HttpMetricsService } from './http-metrics.service.js';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: HttpMetricsService) {}

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4')
  getMetrics(): string {
    return this.metrics.render();
  }
}

import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { HttpObservabilityMiddleware } from '../common/http-observability.middleware.js';
import { HttpMetricsService } from './http-metrics.service.js';
import { MetricsController } from './metrics.controller.js';

@Module({
  controllers: [MetricsController],
  providers: [HttpMetricsService, HttpObservabilityMiddleware],
  exports: [HttpMetricsService],
})
export class MetricsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(HttpObservabilityMiddleware).forRoutes('*');
  }
}

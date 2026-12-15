import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { HttpMetricsService } from '../metrics/http-metrics.service.js';

@Injectable()
export class HttpObservabilityMiddleware implements NestMiddleware {
  constructor(private readonly metrics: HttpMetricsService) {}

  use(request: Request, response: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();

    response.on('finish', () => {
      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const route = request.originalUrl.split('?')[0];
      this.metrics.observe(request.method, route, response.statusCode, durationMs);

      process.stdout.write(
        `${JSON.stringify({
          method: request.method,
          route,
          status: response.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        })}\n`,
      );
    });

    next();
  }
}

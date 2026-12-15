import { HttpMetricsService } from './http-metrics.service.js';

describe('HttpMetricsService', () => {
  it('counts and renders HTTP observations', () => {
    const metrics = new HttpMetricsService();
    metrics.observe('GET', '/health', 200, 12);

    const output = metrics.render();

    expect(output).toContain('http_requests_total');
    expect(output).toContain('http_requests_total{method="GET",route="/health",status="200"} 1');
    expect(output).toContain('http_request_duration_seconds_count');
  });
});

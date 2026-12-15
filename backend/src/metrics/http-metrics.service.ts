import { Injectable } from '@nestjs/common';

type HttpObservation = {
  count: number;
  durationSeconds: number[];
};

@Injectable()
export class HttpMetricsService {
  private readonly requests = new Map<string, HttpObservation>();
  private readonly buckets = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];

  observe(method: string, route: string, status: number, durationMs: number): void {
    const key = `${method}:${route}:${status}`;
    const observation = this.requests.get(key) ?? { count: 0, durationSeconds: [] };
    observation.count += 1;
    observation.durationSeconds.push(durationMs / 1000);
    this.requests.set(key, observation);
  }

  render(): string {
    const lines: string[] = [
      '# HELP nodejs_process_resident_memory_bytes Resident memory.',
      '# TYPE nodejs_process_resident_memory_bytes gauge',
      `nodejs_process_resident_memory_bytes ${process.memoryUsage().rss}`,
      '# HELP nodejs_process_uptime_seconds Process uptime.',
      '# TYPE nodejs_process_uptime_seconds gauge',
      `nodejs_process_uptime_seconds ${process.uptime()}`,
      '# HELP http_requests_total Total HTTP requests.',
      '# TYPE http_requests_total counter',
      '# HELP http_request_duration_seconds HTTP request duration.',
      '# TYPE http_request_duration_seconds histogram',
    ];

    for (const [key, observation] of this.requests) {
      const [method, route, status] = this.parseKey(key);
      const labels = `method="${this.escape(method)}",route="${this.escape(route)}",status="${status}"`;
      lines.push(`http_requests_total{${labels}} ${observation.count}`);

      for (const bucket of this.buckets) {
        const count = observation.durationSeconds.filter((value) => value <= bucket).length;
        lines.push(
          `http_request_duration_seconds_bucket{${labels},le="${bucket}"} ${count}`,
        );
      }
      const count = observation.durationSeconds.length;
      const sum = observation.durationSeconds.reduce((total, value) => total + value, 0);
      lines.push(
        `http_request_duration_seconds_bucket{${labels},le="+Inf"} ${count}`,
      );
      lines.push(`http_request_duration_seconds_count{${labels}} ${count}`);
      lines.push(`http_request_duration_seconds_sum{${labels}} ${sum}`);
    }

    return `${lines.join('\n')}\n`;
  }

  private parseKey(key: string): [string, string, string] {
    const firstColon = key.indexOf(':');
    const remaining = key.slice(firstColon + 1);
    const lastColon = remaining.lastIndexOf(':');
    return [
      key.slice(0, firstColon),
      remaining.slice(0, lastColon),
      remaining.slice(lastColon + 1),
    ];
  }

  private escape(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"');
  }
}

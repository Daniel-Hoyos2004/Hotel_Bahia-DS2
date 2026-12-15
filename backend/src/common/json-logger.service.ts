import { LoggerService } from '@nestjs/common';

export class JsonLogger implements LoggerService {
  private write(level: string, message: unknown, context?: unknown): void {
    const record: Record<string, unknown> = {
      level,
      message: typeof message === 'string' ? message : String(message),
      timestamp: new Date().toISOString(),
    };
    if (context) record.context = String(context);
    process.stdout.write(`${JSON.stringify(record)}\n`);
  }

  log(message: unknown, context?: unknown): void {
    this.write('log', message, context);
  }

  error(message: unknown, trace?: unknown, context?: unknown): void {
    this.write('error', message, context);
    if (trace) this.write('error', trace, context);
  }

  warn(message: unknown, context?: unknown): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: unknown): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: unknown): void {
    this.write('verbose', message, context);
  }

  fatal(message: unknown, context?: unknown): void {
    this.write('fatal', message, context);
  }
}

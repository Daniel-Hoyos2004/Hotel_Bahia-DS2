import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller('version')
export class VersionController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  getVersion(): { version: string; commit: string } {
    return {
      version: this.config.get<string>('APP_VERSION', 'dev'),
      commit: this.config.get<string>('GIT_COMMIT', 'dev'),
    };
  }
}

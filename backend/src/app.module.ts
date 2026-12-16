import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AvailabilityModule } from './availability/availability.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { migrations } from './database/migrations/index.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { RoomTypesModule } from './room-types/room-types.module.js';
import { RoomsModule } from './rooms/rooms.module.js';
import { HealthModule } from './health/health.module.js';
import { VersionModule } from './version/version.module.js';
import { MetricsModule } from './metrics/metrics.module.js';
import { SuppliesModule } from './supplies/supplies.module.js';
import { ReceptionModule } from './reception/reception.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    // Lee las variables de entorno (.env en la raíz del repositorio)
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../.env'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const base = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: false,
          migrations,
          migrationsRun: true,
        };

        if (databaseUrl) {
          return {
            ...base,
            url: databaseUrl,
            ssl: { rejectUnauthorized: false },
          };
        }

        return {
          ...base,
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get<string>('DB_PORT', '5432')),
          username: config.get<string>('DB_USER'),
          password: config.get<string>('DB_PASSWORD'),
          database: config.get<string>('DB_NAME'),
        };
      },
    }),
    RoomTypesModule,
    RoomsModule,
    ReservationsModule,
    AvailabilityModule,
    CatalogModule,
    HealthModule,
    VersionModule,
    MetricsModule,
    SuppliesModule,
    ReceptionModule,
    DashboardModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
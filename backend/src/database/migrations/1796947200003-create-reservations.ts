import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReservations1796947200003 implements MigrationInterface {
  name = 'CreateReservations1796947200003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Extensión necesaria para combinar igualdad (room_id) con rangos de fechas
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);
    await queryRunner.query(`
      CREATE TABLE "reservations" (
        "id" SERIAL PRIMARY KEY,
        "code" varchar(20) NOT NULL UNIQUE,
        "room_id" integer NOT NULL REFERENCES "rooms" ("id") ON DELETE RESTRICT,
        "check_in" date NOT NULL,
        "check_out" date NOT NULL,
        "guests" integer NOT NULL CHECK ("guests" > 0),
        "status" varchar(20) NOT NULL DEFAULT 'PENDING'
          CHECK ("status" IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
        "total_amount" integer NOT NULL CHECK ("total_amount" >= 0),
        "cancellation_fee" integer NOT NULL DEFAULT 0 CHECK ("cancellation_fee" >= 0),
        "guest_name" varchar(120) NOT NULL,
        "guest_email" varchar(160) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "cancelled_at" timestamptz,
        CONSTRAINT "ck_reservations_dates" CHECK ("check_out" > "check_in"),
        -- Una misma habitación no puede tener dos reservas activas con fechas que
        -- se cruzan. El rango [) deja libre la noche de salida.
        CONSTRAINT "ex_reservations_no_overlap" EXCLUDE USING gist (
          "room_id" WITH =,
          daterange("check_in", "check_out", '[)') WITH &&
        ) WHERE ("status" IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS'))
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "reservations"`);
  }
}
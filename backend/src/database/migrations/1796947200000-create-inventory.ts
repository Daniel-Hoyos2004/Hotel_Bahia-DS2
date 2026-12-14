import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventory1796947200000 implements MigrationInterface {
  name = 'CreateInventory1796947200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "room_types" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar(80) NOT NULL UNIQUE,
        "description" text NOT NULL DEFAULT '',
        "capacity" integer NOT NULL CHECK ("capacity" > 0),
        "base_rate" integer NOT NULL CHECK ("base_rate" > 0),
        "amenities" text[] NOT NULL DEFAULT '{}',
        "images" text[] NOT NULL DEFAULT '{}'
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "rooms" (
        "id" SERIAL PRIMARY KEY,
        "number" varchar(10) NOT NULL UNIQUE,
        "floor" integer NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'AVAILABLE'
          CHECK ("status" IN ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE')),
        "room_type_id" integer NOT NULL
          REFERENCES "room_types" ("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_rooms_room_type_id" ON "rooms" ("room_type_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "rooms"`);
    await queryRunner.query(`DROP TABLE "room_types"`);
  }
}
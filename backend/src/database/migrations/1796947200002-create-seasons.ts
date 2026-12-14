import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSeasons1796947200002 implements MigrationInterface {
  name = 'CreateSeasons1796947200002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "seasons" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar(80) NOT NULL,
        "start_date" date NOT NULL,
        "end_date" date NOT NULL,
        "surcharge_percent" integer NOT NULL CHECK ("surcharge_percent" >= 0),
        CONSTRAINT "ck_seasons_dates" CHECK ("end_date" >= "start_date")
      )
    `);
    // Temporadas altas con recargo del 20 %
    await queryRunner.query(`
      INSERT INTO "seasons" ("name", "start_date", "end_date", "surcharge_percent") VALUES
      ('Fin de año 2026-2027', '2026-12-15', '2027-01-15', 20),
      ('Semana Santa 2027', '2027-03-21', '2027-03-28', 20),
      ('Mitad de año 2027', '2027-06-15', '2027-07-15', 20)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "seasons"`);
  }
}
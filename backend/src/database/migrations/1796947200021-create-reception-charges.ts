import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateReceptionCharges1796947200021 implements MigrationInterface {
  name = 'CreateReceptionCharges1796947200021';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "reservation_charges" (
        "id" SERIAL PRIMARY KEY,
        "reservation_id" integer NOT NULL
          REFERENCES "reservations" ("id") ON DELETE CASCADE,
        "description" varchar(160) NOT NULL,
        "quantity" integer NOT NULL CHECK ("quantity" > 0),
        "unit_price" integer NOT NULL CHECK ("unit_price" >= 0),
        "amount" integer NOT NULL CHECK ("amount" >= 0),
        "created_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "reservation_charges"`);
  }
}

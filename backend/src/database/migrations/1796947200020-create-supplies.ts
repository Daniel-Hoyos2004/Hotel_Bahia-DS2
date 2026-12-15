import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSupplies1796947200020 implements MigrationInterface {
  name = 'CreateSupplies1796947200020';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "supply_items" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar(120) NOT NULL UNIQUE,
        "category" varchar(20) NOT NULL
          CHECK ("category" IN ('TOWEL', 'KIT', 'MINIBAR')),
        "unit_price" integer NULL CHECK ("unit_price" IS NULL OR "unit_price" >= 0),
        CONSTRAINT "ck_supply_item_minibar_price" CHECK (
          ("category" = 'MINIBAR' AND "unit_price" IS NOT NULL)
          OR ("category" <> 'MINIBAR' AND "unit_price" IS NULL)
        )
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "room_supplies" (
        "id" SERIAL PRIMARY KEY,
        "room_id" integer NOT NULL REFERENCES "rooms" ("id") ON DELETE CASCADE,
        "supply_item_id" integer NOT NULL REFERENCES "supply_items" ("id") ON DELETE RESTRICT,
        "quantity" integer NOT NULL DEFAULT 0 CHECK ("quantity" >= 0),
        "min_quantity" integer NOT NULL DEFAULT 0 CHECK ("min_quantity" >= 0),
        UNIQUE ("room_id", "supply_item_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_room_supplies_room_id" ON "room_supplies" ("room_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_room_supplies_alert" ON "room_supplies" ("quantity", "min_quantity")`,
    );

    await queryRunner.query(`
      INSERT INTO "supply_items" ("name", "category", "unit_price") VALUES
      ('Toalla de baño', 'TOWEL', NULL),
      ('Toalla de mano', 'TOWEL', NULL),
      ('Kit dental', 'KIT', NULL),
      ('Kit de aseo', 'KIT', NULL),
      ('Agua', 'MINIBAR', 5000),
      ('Gaseosa', 'MINIBAR', 7000),
      ('Snack salado', 'MINIBAR', 9000),
      ('Chocolate', 'MINIBAR', 8000),
      ('Cerveza', 'MINIBAR', 12000)
    `);

    await queryRunner.query(`
      INSERT INTO "room_supplies" ("room_id", "supply_item_id", "quantity", "min_quantity")
      SELECT r."id", s."id",
        CASE s."category"
          WHEN 'TOWEL' THEN 8
          WHEN 'KIT' THEN 4
          WHEN 'MINIBAR' THEN 6
        END,
        CASE s."category"
          WHEN 'TOWEL' THEN 2
          WHEN 'KIT' THEN 1
          WHEN 'MINIBAR' THEN 2
        END
      FROM "rooms" r
      CROSS JOIN "supply_items" s
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "room_supplies"`);
    await queryRunner.query(`DROP TABLE "supply_items"`);
  }
}

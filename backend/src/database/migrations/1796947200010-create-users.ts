import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1796947200010 implements MigrationInterface {
  name = 'CreateUsers1796947200010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar(120) NOT NULL,
        "email" varchar(160) NOT NULL UNIQUE,
        "password_hash" varchar(256) NOT NULL,
        "role" varchar(20) NOT NULL DEFAULT 'GUEST'
          CHECK ("role" IN ('GUEST', 'RECEPTIONIST', 'ADMIN')),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
  }
}

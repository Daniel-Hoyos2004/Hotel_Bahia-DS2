import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReservationOwner1796947200011 implements MigrationInterface {
  name = 'AddReservationOwner1796947200011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD "user_id" integer NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "fk_reservations_user"
       FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "fk_reservations_user"`,
    );
    await queryRunner.query(`ALTER TABLE "reservations" DROP COLUMN "user_id"`);
  }
}

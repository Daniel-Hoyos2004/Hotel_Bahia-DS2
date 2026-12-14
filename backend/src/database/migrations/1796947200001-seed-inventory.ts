import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedInventory1796947200001 implements MigrationInterface {
  name = 'SeedInventory1796947200001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 3 tipos de habitación (RF-08)
    await queryRunner.query(`
      INSERT INTO "room_types" ("name", "description", "capacity", "base_rate", "amenities", "images") VALUES
      ('Estándar',
       'Habitación cómoda para una o dos personas, con cama doble y escritorio.',
       2, 180000,
       ARRAY['Wi-Fi', 'Aire acondicionado', 'TV', 'Baño privado'],
       ARRAY['/images/rooms/estandar.jpg']),
      ('Superior',
       'Espacio amplio con dos camas dobles y zona de estar, ideal para familias pequeñas.',
       4, 280000,
       ARRAY['Wi-Fi', 'Aire acondicionado', 'TV', 'Baño privado', 'Minibar', 'Balcón'],
       ARRAY['/images/rooms/superior.jpg']),
      ('Suite',
       'Suite con sala independiente, cama king y vista a la bahía.',
       4, 450000,
       ARRAY['Wi-Fi', 'Aire acondicionado', 'TV', 'Baño privado', 'Minibar', 'Jacuzzi', 'Vista a la bahía'],
       ARRAY['/images/rooms/suite.jpg'])
    `);

    // 15 habitaciones: 8 Estándar (piso 1), 5 Superior (piso 2), 2 Suite (piso 3)
    const rooms: Array<[string, number, string]> = [];
    for (let n = 101; n <= 108; n++) rooms.push([String(n), 1, 'Estándar']);
    for (let n = 201; n <= 205; n++) rooms.push([String(n), 2, 'Superior']);
    for (let n = 301; n <= 302; n++) rooms.push([String(n), 3, 'Suite']);

    for (const [number, floor, typeName] of rooms) {
      await queryRunner.query(
        `INSERT INTO "rooms" ("number", "floor", "room_type_id")
         SELECT $1::varchar, $2::int, "id" FROM "room_types" WHERE "name" = $3::varchar`,
        [number, floor, typeName],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "rooms" WHERE "room_type_id" IN
        (SELECT "id" FROM "room_types" WHERE "name" IN ('Estándar', 'Superior', 'Suite'))
    `);
    await queryRunner.query(
      `DELETE FROM "room_types" WHERE "name" IN ('Estándar', 'Superior', 'Suite')`,
    );
  }
}
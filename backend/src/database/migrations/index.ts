import { CreateInventory1796947200000 } from './1796947200000-create-inventory.js';
import { SeedInventory1796947200001 } from './1796947200001-seed-inventory.js';
import { CreateSeasons1796947200002 } from './1796947200002-create-seasons.js';
import { CreateReservations1796947200003 } from './1796947200003-create-reservations.js';
import { CreateUsers1796947200010 } from './1796947200010-create-users.js';
import { AddReservationOwner1796947200011 } from './1796947200011-add-reservation-owner.js';
import { CreateSupplies1796947200020 } from './1796947200020-create-supplies.js';
import { CreateReceptionCharges1796947200021 } from './1796947200021-create-reception-charges.js';

// Lista ordenada de migraciones. Cada integrante agrega las suyas al final.
export const migrations = [
  CreateInventory1796947200000,
  SeedInventory1796947200001,
  CreateSeasons1796947200002,
  CreateReservations1796947200003,
  CreateUsers1796947200010,
  AddReservationOwner1796947200011,
  CreateSupplies1796947200020,
  CreateReceptionCharges1796947200021,
];
import { sql } from 'kysely';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from './database.js';

const environment = loadEnvironment();
const database = createDatabase(environment);

try {
  await sql`select 1 as connection_ok`.execute(database);
  console.log('Forbindelsen til ProductSync-databasen virker.');
} finally {
  await database.destroy();
}

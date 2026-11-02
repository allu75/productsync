import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FileMigrationProvider, Migrator } from 'kysely/migration';
import { loadEnvironment } from '../config/env.js';
import { createDatabase } from './database.js';

const environment = loadEnvironment();
const database = createDatabase(environment);
const migrationFolder = fileURLToPath(new URL('./migrations', import.meta.url));

const migrator = new Migrator({
  db: database,
  provider: new FileMigrationProvider({
    fs,
    path,
    migrationFolder,
    import: (modulePath) => import(pathToFileURL(modulePath).href),
  }),
});

try {
  const { error, results } = await migrator.migrateToLatest();

  for (const result of results ?? []) {
    console.log(`${result.status}: ${result.migrationName}`);
  }

  if (error) {
    console.error('Databasemigrationen fejlede.');
    throw error;
  }

  console.log('Databasemigrationerne er ajour.');
} finally {
  await database.destroy();
}

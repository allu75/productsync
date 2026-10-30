import { Kysely, MysqlDialect } from 'kysely';
import { createPool } from 'mysql2';
import type { Environment } from '../config/env.js';
import type { DB } from './generated.js';

export function createDatabase(environment: Environment) {
  return new Kysely<DB>({
    dialect: new MysqlDialect({
      pool: createPool({
        host: environment.DB_HOST,
        port: environment.DB_PORT,
        database: environment.DB_NAME,
        user: environment.DB_USER,
        password: environment.DB_PASSWORD,
      }),
    }),
  });
}

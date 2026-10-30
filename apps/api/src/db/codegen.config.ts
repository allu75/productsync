import { defineConfig } from 'kysely-codegen';
import { loadEnvironment } from '../config/env.js';

process.loadEnvFile('.env');

const environment = loadEnvironment();
const connectionUrl = new URL('mysql://localhost');
connectionUrl.hostname = environment.DB_HOST;
connectionUrl.port = String(environment.DB_PORT);
connectionUrl.username = environment.DB_USER;
connectionUrl.password = environment.DB_PASSWORD;
connectionUrl.pathname = environment.DB_NAME;

export default defineConfig({
  dialect: 'mysql',
  excludePattern: '^kysely_',
  outFile: './src/db/generated.ts',
  url: connectionUrl.toString(),
});

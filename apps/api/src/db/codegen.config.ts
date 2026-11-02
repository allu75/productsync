import { defineConfig } from 'kysely-codegen';

process.loadEnvFile('.env');

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Miljøvariablen ${name} mangler til database-codegen.`);
  }
  return value;
}

const databasePort = process.env.DB_PORT ?? '3306';
if (!/^\d+$/.test(databasePort) || Number(databasePort) < 1) {
  throw new Error('Miljøvariablen DB_PORT er ugyldig til database-codegen.');
}

const connectionUrl = new URL('mysql://localhost');
connectionUrl.hostname = requiredEnvironmentValue('DB_HOST');
connectionUrl.port = databasePort;
connectionUrl.username = requiredEnvironmentValue('DB_USER');
connectionUrl.password = requiredEnvironmentValue('DB_PASSWORD');
connectionUrl.pathname = requiredEnvironmentValue('DB_NAME');

export default defineConfig({
  dialect: 'mysql',
  excludePattern: '^kysely_',
  outFile: './generated.ts',
  url: connectionUrl.toString(),
});

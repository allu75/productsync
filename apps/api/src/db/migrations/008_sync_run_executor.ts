import type { Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .alterTable('sync_runs')
    .addColumn('started_by_user_id', 'varchar(128)')
    .execute();
  await database.schema
    .createIndex('sync_runs_started_by_user_id_index')
    .on('sync_runs')
    .column('started_by_user_id')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .dropIndex('sync_runs_started_by_user_id_index')
    .on('sync_runs')
    .execute();
  await database.schema
    .alterTable('sync_runs')
    .dropColumn('started_by_user_id')
    .execute();
}

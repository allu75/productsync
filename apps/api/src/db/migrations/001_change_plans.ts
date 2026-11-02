import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('change_plans')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('import_run_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('status', 'varchar(32)', (column) => column.notNull())
    .addColumn('created_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('content_hash', 'char(64)', (column) => column.notNull())
    .addColumn('document_json', 'json', (column) => column.notNull())
    .addCheckConstraint(
      'change_plans_status_check',
      sql`status in ('blocked', 'ready-for-approval')`,
    )
    .addCheckConstraint(
      'change_plans_content_hash_check',
      sql`content_hash regexp '^[0-9a-f]{64}$'`,
    )
    .execute();

  await database.schema
    .createIndex('change_plans_import_run_id_index')
    .on('change_plans')
    .column('import_run_id')
    .execute();

  await database.schema
    .createTable('change_plan_approvals')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('plan_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('actor_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('approved_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('note', 'varchar(1000)')
    .addColumn('plan_fingerprint', 'char(64)', (column) => column.notNull())
    .addColumn('plan_snapshot_json', 'json', (column) => column.notNull())
    .addForeignKeyConstraint(
      'change_plan_approvals_plan_id_fk',
      ['plan_id'],
      'change_plans',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addUniqueConstraint('change_plan_approvals_plan_id_unique', ['plan_id'])
    .addCheckConstraint(
      'change_plan_approvals_fingerprint_check',
      sql`plan_fingerprint regexp '^[0-9a-f]{64}$'`,
    )
    .execute();

  await database.schema
    .createIndex('change_plan_approvals_actor_user_id_index')
    .on('change_plan_approvals')
    .column('actor_user_id')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('change_plan_approvals').execute();
  await database.schema.dropTable('change_plans').execute();
}

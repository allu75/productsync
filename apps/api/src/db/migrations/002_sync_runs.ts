import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('sync_runs')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('plan_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('approval_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('plan_fingerprint', 'char(64)', (column) => column.notNull())
    .addColumn('initiated_by_user_id', 'varchar(128)', (column) =>
      column.notNull(),
    )
    .addColumn('retry_of_run_id', 'varchar(128)')
    .addColumn('status', 'varchar(32)', (column) => column.notNull())
    .addColumn('prepared_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('started_at', 'datetime(3)')
    .addColumn('completed_at', 'datetime(3)')
    .addForeignKeyConstraint(
      'sync_runs_plan_id_fk',
      ['plan_id'],
      'change_plans',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addForeignKeyConstraint(
      'sync_runs_approval_id_fk',
      ['approval_id'],
      'change_plan_approvals',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addForeignKeyConstraint(
      'sync_runs_retry_of_run_id_fk',
      ['retry_of_run_id'],
      'sync_runs',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'sync_runs_status_check',
      sql`status in ('prepared', 'running', 'completed', 'partially-failed', 'failed')`,
    )
    .addCheckConstraint(
      'sync_runs_plan_fingerprint_check',
      sql`plan_fingerprint regexp '^[0-9a-f]{64}$'`,
    )
    .execute();

  await database.schema
    .createIndex('sync_runs_plan_id_index')
    .on('sync_runs')
    .column('plan_id')
    .execute();
  await database.schema
    .createIndex('sync_runs_approval_id_index')
    .on('sync_runs')
    .column('approval_id')
    .execute();
  await database.schema
    .createIndex('sync_runs_retry_of_run_id_index')
    .on('sync_runs')
    .column('retry_of_run_id')
    .execute();

  await database.schema
    .createTable('sync_run_actions')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('run_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('action_index', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('action_type', 'varchar(32)', (column) => column.notNull())
    .addColumn('status', 'varchar(32)', (column) => column.notNull())
    .addColumn('candidate_key', 'varchar(255)', (column) => column.notNull())
    .addColumn('source_variant_indexes_json', 'json', (column) =>
      column.notNull(),
    )
    .addColumn('destination_product_id', 'integer', (column) =>
      column.unsigned(),
    )
    .addColumn('destination_variant_id', 'integer', (column) =>
      column.unsigned(),
    )
    .addColumn('field_name', 'varchar(64)')
    .addColumn('action_json', 'json', (column) => column.notNull())
    .addColumn('error_code', 'varchar(128)')
    .addColumn('error_message', 'varchar(1000)')
    .addColumn('started_at', 'datetime(3)')
    .addColumn('completed_at', 'datetime(3)')
    .addForeignKeyConstraint(
      'sync_run_actions_run_id_fk',
      ['run_id'],
      'sync_runs',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addUniqueConstraint('sync_run_actions_run_index_unique', [
      'run_id',
      'action_index',
    ])
    .addCheckConstraint(
      'sync_run_actions_type_check',
      sql`action_type in ('field-update', 'product-create')`,
    )
    .addCheckConstraint(
      'sync_run_actions_status_check',
      sql`status in ('pending', 'succeeded', 'blocked', 'failed')`,
    )
    .execute();

  await database.schema
    .createIndex('sync_run_actions_run_id_index')
    .on('sync_run_actions')
    .column('run_id')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('sync_run_actions').execute();
  await database.schema.dropTable('sync_runs').execute();
}

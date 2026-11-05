import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('conflict_decisions')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('import_run_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('candidate_key', 'varchar(512)', (column) => column.notNull())
    .addColumn('source_variant_index', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('destination_product_id', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('destination_variant_id', 'integer', (column) =>
      column.unsigned(),
    )
    .addColumn('field_name', 'varchar(64)', (column) => column.notNull())
    .addColumn('actor_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('decided_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('action', 'varchar(32)', (column) => column.notNull())
    .addColumn('selected_value_json', 'json', (column) => column.notNull())
    .addColumn('note', 'varchar(1000)')
    .addColumn('comparison_snapshot_json', 'json', (column) => column.notNull())
    .addForeignKeyConstraint(
      'conflict_decisions_actor_fk',
      ['actor_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'conflict_decisions_action_check',
      sql`action in ('keep-existing', 'use-supplier')`,
    )
    .execute();

  await database.schema
    .createIndex('conflict_decisions_import_variant_field_index')
    .on('conflict_decisions')
    .columns([
      'import_run_id',
      'candidate_key',
      'source_variant_index',
      'field_name',
    ])
    .execute();

  await database.schema
    .createIndex('conflict_decisions_actor_time_index')
    .on('conflict_decisions')
    .columns(['actor_user_id', 'decided_at'])
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('conflict_decisions').execute();
}

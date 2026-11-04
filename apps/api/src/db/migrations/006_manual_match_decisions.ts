import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('manual_match_decisions')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('import_run_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('candidate_key', 'varchar(512)', (column) => column.notNull())
    .addColumn('source_variant_index', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('source_record_index', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('actor_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('decided_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('action', 'varchar(32)', (column) => column.notNull())
    .addColumn('destination_product_id', 'integer', (column) =>
      column.unsigned(),
    )
    .addColumn('destination_variant_id', 'integer', (column) =>
      column.unsigned(),
    )
    .addColumn('note', 'varchar(1000)')
    .addColumn('automatic_match_snapshot_json', 'json', (column) =>
      column.notNull(),
    )
    .addForeignKeyConstraint(
      'manual_match_decisions_actor_fk',
      ['actor_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'manual_match_decisions_action_check',
      sql`action in ('select-existing', 'create-new', 'ignore')`,
    )
    .addCheckConstraint(
      'manual_match_decisions_destination_check',
      sql`(
        action = 'select-existing'
        and destination_product_id is not null
      ) or (
        action in ('create-new', 'ignore')
        and destination_product_id is null
        and destination_variant_id is null
      )`,
    )
    .execute();

  await database.schema
    .createIndex('manual_match_decisions_import_candidate_index')
    .on('manual_match_decisions')
    .columns(['import_run_id', 'candidate_key', 'source_variant_index'])
    .execute();

  await database.schema
    .createIndex('manual_match_decisions_actor_time_index')
    .on('manual_match_decisions')
    .columns(['actor_user_id', 'decided_at'])
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('manual_match_decisions').execute();
}

import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('supplier_mapping_profiles')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('name', 'varchar(255)', (column) => column.notNull().unique())
    .addColumn('source_format', 'varchar(8)', (column) => column.notNull())
    .addColumn('version', 'integer', (column) =>
      column.unsigned().notNull().defaultTo(1),
    )
    .addColumn('document_json', 'json', (column) => column.notNull())
    .addColumn('created_by_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('updated_by_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('created_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('updated_at', 'datetime(3)', (column) => column.notNull())
    .addForeignKeyConstraint(
      'supplier_mapping_profiles_created_by_fk',
      ['created_by_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addForeignKeyConstraint(
      'supplier_mapping_profiles_updated_by_fk',
      ['updated_by_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'supplier_mapping_profiles_source_format_check',
      sql`source_format in ('csv', 'xml')`,
    )
    .addCheckConstraint(
      'supplier_mapping_profiles_version_check',
      sql`version >= 1`,
    )
    .execute();

  await database.schema
    .createIndex('supplier_mapping_profiles_updated_at_index')
    .on('supplier_mapping_profiles')
    .column('updated_at')
    .execute();

  await database.schema
    .createTable('supplier_mapping_profile_events')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('profile_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('actor_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('event_type', 'varchar(16)', (column) => column.notNull())
    .addColumn('profile_version', 'integer', (column) =>
      column.unsigned().notNull(),
    )
    .addColumn('document_json', 'json', (column) => column.notNull())
    .addColumn('occurred_at', 'datetime(3)', (column) => column.notNull())
    .addForeignKeyConstraint(
      'supplier_mapping_profile_events_profile_fk',
      ['profile_id'],
      'supplier_mapping_profiles',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addForeignKeyConstraint(
      'supplier_mapping_profile_events_actor_fk',
      ['actor_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'supplier_mapping_profile_events_type_check',
      sql`event_type in ('created', 'updated')`,
    )
    .addCheckConstraint(
      'supplier_mapping_profile_events_version_check',
      sql`profile_version >= 1`,
    )
    .execute();

  await database.schema
    .createIndex('supplier_mapping_profile_events_profile_index')
    .on('supplier_mapping_profile_events')
    .columns(['profile_id', 'profile_version'])
    .execute();
  await database.schema
    .createIndex('supplier_mapping_profile_events_occurred_at_index')
    .on('supplier_mapping_profile_events')
    .column('occurred_at')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('supplier_mapping_profile_events').execute();
  await database.schema.dropTable('supplier_mapping_profiles').execute();
}

import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('user_admin_events')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('actor_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('target_user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('event_type', 'varchar(32)', (column) => column.notNull())
    .addColumn('result', 'varchar(32)', (column) => column.notNull())
    .addColumn('target_email', 'varchar(320)', (column) => column.notNull())
    .addColumn('target_role', 'varchar(32)', (column) => column.notNull())
    .addColumn('occurred_at', 'datetime(3)', (column) => column.notNull())
    .addForeignKeyConstraint(
      'user_admin_events_actor_user_id_fk',
      ['actor_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addForeignKeyConstraint(
      'user_admin_events_target_user_id_fk',
      ['target_user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('restrict').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'user_admin_events_type_check',
      sql`event_type in ('user-created', 'user-deactivated')`,
    )
    .addCheckConstraint(
      'user_admin_events_result_check',
      sql`result in ('succeeded')`,
    )
    .addCheckConstraint(
      'user_admin_events_target_role_check',
      sql`target_role in ('admin', 'operator')`,
    )
    .execute();

  await database.schema
    .createIndex('user_admin_events_actor_user_id_index')
    .on('user_admin_events')
    .column('actor_user_id')
    .execute();
  await database.schema
    .createIndex('user_admin_events_target_user_id_index')
    .on('user_admin_events')
    .column('target_user_id')
    .execute();
  await database.schema
    .createIndex('user_admin_events_occurred_at_index')
    .on('user_admin_events')
    .column('occurred_at')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('user_admin_events').execute();
}

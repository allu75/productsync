import { sql, type Kysely } from 'kysely';

export async function up(database: Kysely<unknown>): Promise<void> {
  await database.schema
    .createTable('users')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('email', 'varchar(320)', (column) => column.notNull().unique())
    .addColumn('password_hash', 'varchar(512)', (column) => column.notNull())
    .addColumn('role', 'varchar(32)', (column) => column.notNull())
    .addColumn('active', 'boolean', (column) =>
      column.notNull().defaultTo(true),
    )
    .addColumn('created_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('updated_at', 'datetime(3)', (column) => column.notNull())
    .addCheckConstraint('users_role_check', sql`role in ('admin', 'operator')`)
    .addCheckConstraint('users_active_check', sql`active in (0, 1)`)
    .execute();

  await database.schema
    .createTable('user_sessions')
    .addColumn('id', 'varchar(128)', (column) => column.primaryKey())
    .addColumn('user_id', 'varchar(128)', (column) => column.notNull())
    .addColumn('token_hash', 'char(64)', (column) => column.notNull().unique())
    .addColumn('created_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('expires_at', 'datetime(3)', (column) => column.notNull())
    .addColumn('revoked_at', 'datetime(3)')
    .addForeignKeyConstraint(
      'user_sessions_user_id_fk',
      ['user_id'],
      'users',
      ['id'],
      (constraint) => constraint.onDelete('cascade').onUpdate('restrict'),
    )
    .addCheckConstraint(
      'user_sessions_token_hash_check',
      sql`token_hash regexp '^[0-9a-f]{64}$'`,
    )
    .addCheckConstraint(
      'user_sessions_expiry_check',
      sql`expires_at > created_at`,
    )
    .addCheckConstraint(
      'user_sessions_revocation_check',
      sql`revoked_at is null or revoked_at >= created_at`,
    )
    .execute();

  await database.schema
    .createIndex('user_sessions_user_id_index')
    .on('user_sessions')
    .column('user_id')
    .execute();
  await database.schema
    .createIndex('user_sessions_expires_at_index')
    .on('user_sessions')
    .column('expires_at')
    .execute();
}

export async function down(database: Kysely<unknown>): Promise<void> {
  await database.schema.dropTable('user_sessions').execute();
  await database.schema.dropTable('users').execute();
}

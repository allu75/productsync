import type { Kysely, Selectable } from 'kysely';
import { z } from 'zod';
import type { DB, Users } from '../db/generated.js';
import { emailAddressSchema } from './credentials.js';

export const userRoleSchema = z.enum(['admin', 'operator']);

export const authUserSchema = z.object({
  id: z.string().min(1).max(128),
  email: emailAddressSchema,
  passwordHash: z.string().min(1).max(512),
  role: userRoleSchema,
  active: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type AuthUser = z.infer<typeof authUserSchema>;
type UserRow = Selectable<Users>;

export class UserPersistenceConflictError extends Error {
  readonly code = 'USER_PERSISTENCE_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'UserPersistenceConflictError';
  }
}

export class StoredUserInvalidError extends Error {
  readonly code = 'STORED_USER_INVALID';

  constructor() {
    super('Databasen indeholdt en ugyldig bruger.');
    this.name = 'StoredUserInvalidError';
  }
}

export function encodeUserRow(userInput: AuthUser) {
  const user = authUserSchema.parse(userInput);
  return {
    id: user.id,
    email: user.email,
    password_hash: user.passwordHash,
    role: user.role,
    active: user.active ? 1 : 0,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

export function decodeUserRow(row: UserRow): AuthUser {
  const result = authUserSchema.safeParse({
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    active: row.active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });

  if (!result.success || (row.active !== 0 && row.active !== 1)) {
    throw new StoredUserInvalidError();
  }

  return result.data;
}

export async function countUsers(database: Kysely<DB>): Promise<number> {
  const result = await database
    .selectFrom('users')
    .select(({ fn }) => fn.countAll<number>().as('count'))
    .executeTakeFirstOrThrow();
  return Number(result.count);
}

export async function findUserById(
  database: Kysely<DB>,
  id: string,
): Promise<AuthUser | null> {
  const row = await database
    .selectFrom('users')
    .selectAll()
    .where('id', '=', id)
    .executeTakeFirst();
  return row ? decodeUserRow(row) : null;
}

export async function findUserByEmail(
  database: Kysely<DB>,
  email: string,
): Promise<AuthUser | null> {
  const normalizedEmail = emailAddressSchema.parse(email);
  const row = await database
    .selectFrom('users')
    .selectAll()
    .where('email', '=', normalizedEmail)
    .executeTakeFirst();
  return row ? decodeUserRow(row) : null;
}

export async function createUser(
  database: Kysely<DB>,
  userInput: AuthUser,
): Promise<AuthUser> {
  const user = authUserSchema.parse(userInput);
  const existing = await findUserByEmail(database, user.email);
  if (existing) {
    throw new UserPersistenceConflictError(
      'Der findes allerede en bruger med denne e-mailadresse.',
    );
  }

  try {
    await database.insertInto('users').values(encodeUserRow(user)).execute();
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ER_DUP_ENTRY'
    ) {
      throw new UserPersistenceConflictError(
        'Brugerens id eller e-mailadresse findes allerede.',
      );
    }
    throw error;
  }

  return structuredClone(user);
}

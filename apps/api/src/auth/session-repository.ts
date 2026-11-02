import type { Kysely, Selectable } from 'kysely';
import { z } from 'zod';
import type { DB, UserSessions } from '../db/generated.js';
import {
  createSessionToken,
  hashSessionToken,
  SESSION_DURATION_MS,
} from './session-token.js';
import { decodeUserRow, type AuthUser } from './user-repository.js';

export const storedSessionSchema = z.object({
  id: z.string().min(1).max(128),
  userId: z.string().min(1).max(128),
  tokenHash: z.string().regex(/^[0-9a-f]{64}$/),
  createdAt: z.date(),
  expiresAt: z.date(),
  revokedAt: z.date().nullable(),
});

export type StoredSession = z.infer<typeof storedSessionSchema>;
type SessionRow = Selectable<UserSessions>;

export interface CreatedSession {
  session: StoredSession;
  token: string;
}

export interface AuthenticatedSession {
  session: StoredSession;
  user: AuthUser;
}

export class StoredSessionInvalidError extends Error {
  readonly code = 'STORED_SESSION_INVALID';

  constructor() {
    super('Databasen indeholdt en ugyldig session.');
    this.name = 'StoredSessionInvalidError';
  }
}

export function encodeSessionRow(sessionInput: StoredSession) {
  const session = storedSessionSchema.parse(sessionInput);
  if (session.expiresAt <= session.createdAt) {
    throw new StoredSessionInvalidError();
  }
  return {
    id: session.id,
    user_id: session.userId,
    token_hash: session.tokenHash,
    created_at: session.createdAt,
    expires_at: session.expiresAt,
    revoked_at: session.revokedAt,
  };
}

export function decodeSessionRow(row: SessionRow): StoredSession {
  const result = storedSessionSchema.safeParse({
    id: row.id,
    userId: row.user_id,
    tokenHash: row.token_hash,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
  });
  if (
    !result.success ||
    result.data.expiresAt <= result.data.createdAt ||
    (result.data.revokedAt !== null &&
      result.data.revokedAt < result.data.createdAt)
  ) {
    throw new StoredSessionInvalidError();
  }
  return result.data;
}

export async function saveNewSession(
  database: Kysely<DB>,
  userId: string,
  now = new Date(),
): Promise<CreatedSession> {
  const generated = createSessionToken();
  const session = storedSessionSchema.parse({
    id: generated.sessionId,
    userId,
    tokenHash: generated.tokenHash,
    createdAt: now,
    expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
    revokedAt: null,
  });
  await database
    .insertInto('user_sessions')
    .values(encodeSessionRow(session))
    .execute();
  return { session, token: generated.token };
}

export async function authenticateSessionToken(
  database: Kysely<DB>,
  token: string,
  now = new Date(),
): Promise<AuthenticatedSession | null> {
  const row = await database
    .selectFrom('user_sessions')
    .innerJoin('users', 'users.id', 'user_sessions.user_id')
    .selectAll('user_sessions')
    .select([
      'users.id as auth_user_id',
      'users.email as auth_user_email',
      'users.password_hash as auth_user_password_hash',
      'users.role as auth_user_role',
      'users.active as auth_user_active',
      'users.created_at as auth_user_created_at',
      'users.updated_at as auth_user_updated_at',
    ])
    .where('user_sessions.token_hash', '=', hashSessionToken(token))
    .where('user_sessions.revoked_at', 'is', null)
    .where('user_sessions.expires_at', '>', now)
    .where('users.active', '=', 1)
    .executeTakeFirst();

  if (!row) return null;

  return {
    session: decodeSessionRow(row),
    user: decodeUserRow({
      id: row.auth_user_id,
      email: row.auth_user_email,
      password_hash: row.auth_user_password_hash,
      role: row.auth_user_role,
      active: row.auth_user_active,
      created_at: row.auth_user_created_at,
      updated_at: row.auth_user_updated_at,
    }),
  };
}

export async function revokeSession(
  database: Kysely<DB>,
  token: string,
  revokedAt = new Date(),
): Promise<boolean> {
  const result = await database
    .updateTable('user_sessions')
    .set({ revoked_at: revokedAt })
    .where('token_hash', '=', hashSessionToken(token))
    .where('revoked_at', 'is', null)
    .executeTakeFirst();
  return result.numUpdatedRows === 1n;
}

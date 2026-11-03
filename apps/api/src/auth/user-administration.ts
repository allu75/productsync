import { randomUUID } from 'node:crypto';
import type { Kysely } from 'kysely';
import { z } from 'zod';
import type { DB } from '../db/generated.js';
import {
  hashPassword,
  normalizeEmailAddress,
  passwordSchema,
} from './credentials.js';
import type { AuthenticatedUser } from './auth-service.js';
import {
  createUser,
  findUserById,
  userRoleSchema,
  type AuthUser,
} from './user-repository.js';

export const managedUserSchema = z.object({
  userId: z.string().min(1).max(128),
  email: z.string().email().max(320),
  role: userRoleSchema,
  active: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ManagedUser = z.infer<typeof managedUserSchema>;

export class UserAdministrationForbiddenError extends Error {
  readonly code = 'USER_ADMINISTRATION_FORBIDDEN';

  constructor(message = 'Administratorrollen er påkrævet.') {
    super(message);
    this.name = 'UserAdministrationForbiddenError';
  }
}

export class ManagedUserNotFoundError extends Error {
  readonly code = 'MANAGED_USER_NOT_FOUND';

  constructor() {
    super('Brugeren blev ikke fundet.');
    this.name = 'ManagedUserNotFoundError';
  }
}

function requireAdministrator(actor: AuthenticatedUser): void {
  if (actor.role !== 'admin') throw new UserAdministrationForbiddenError();
}

export function toManagedUser(user: AuthUser): ManagedUser {
  return managedUserSchema.parse({
    userId: user.id,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  });
}

async function saveAdministrationEvent(
  database: Kysely<DB>,
  input: {
    eventId: string;
    actorUserId: string;
    target: AuthUser;
    eventType: 'user-created' | 'user-deactivated';
    occurredAt: Date;
  },
): Promise<void> {
  await database
    .insertInto('user_admin_events')
    .values({
      id: input.eventId,
      actor_user_id: input.actorUserId,
      target_user_id: input.target.id,
      event_type: input.eventType,
      result: 'succeeded',
      target_email: input.target.email,
      target_role: input.target.role,
      occurred_at: input.occurredAt,
    })
    .execute();
}

export async function listManagedUsers(
  database: Kysely<DB>,
  actor: AuthenticatedUser,
): Promise<ManagedUser[]> {
  requireAdministrator(actor);
  const rows = await database
    .selectFrom('users')
    .select(['id', 'email', 'role', 'active', 'created_at', 'updated_at'])
    .orderBy('email', 'asc')
    .execute();
  return rows.map((row) =>
    managedUserSchema.parse({
      userId: row.id,
      email: row.email,
      role: row.role,
      active: row.active === 1,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    }),
  );
}

export async function createManagedUser(
  database: Kysely<DB>,
  actor: AuthenticatedUser,
  input: { email: string; password: string; role: 'admin' | 'operator' },
  context: { userId?: string; eventId?: string; now?: Date } = {},
): Promise<ManagedUser> {
  requireAdministrator(actor);
  const email = normalizeEmailAddress(input.email);
  const password = passwordSchema.parse(input.password);
  const role = userRoleSchema.parse(input.role);
  const passwordHash = await hashPassword(password);
  const now = context.now ?? new Date();

  return database.transaction().execute(async (transaction) => {
    const user = await createUser(transaction, {
      id: context.userId ?? randomUUID(),
      email,
      passwordHash,
      role,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    await saveAdministrationEvent(transaction, {
      eventId: context.eventId ?? randomUUID(),
      actorUserId: actor.userId,
      target: user,
      eventType: 'user-created',
      occurredAt: now,
    });
    return toManagedUser(user);
  });
}

export async function deactivateManagedUser(
  database: Kysely<DB>,
  actor: AuthenticatedUser,
  targetUserId: string,
  context: { eventId?: string; now?: Date } = {},
): Promise<ManagedUser> {
  requireAdministrator(actor);
  if (targetUserId === actor.userId) {
    throw new UserAdministrationForbiddenError(
      'En administrator må ikke deaktivere sin egen konto.',
    );
  }
  const now = context.now ?? new Date();

  return database.transaction().execute(async (transaction) => {
    const existing = await findUserById(transaction, targetUserId);
    if (!existing) throw new ManagedUserNotFoundError();
    if (!existing.active) return toManagedUser(existing);

    const update = await transaction
      .updateTable('users')
      .set({ active: 0, updated_at: now })
      .where('id', '=', targetUserId)
      .where('active', '=', 1)
      .executeTakeFirst();
    if (update.numUpdatedRows !== 1n) {
      throw new Error('Brugeren blev ændret samtidigt. Prøv igen.');
    }

    await transaction
      .updateTable('user_sessions')
      .set({ revoked_at: now })
      .where('user_id', '=', targetUserId)
      .where('revoked_at', 'is', null)
      .execute();

    const deactivated = { ...existing, active: false, updatedAt: now };
    await saveAdministrationEvent(transaction, {
      eventId: context.eventId ?? randomUUID(),
      actorUserId: actor.userId,
      target: deactivated,
      eventType: 'user-deactivated',
      occurredAt: now,
    });
    return toManagedUser(deactivated);
  });
}

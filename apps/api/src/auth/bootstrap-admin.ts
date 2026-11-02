import { randomUUID } from 'node:crypto';
import type { Kysely } from 'kysely';
import type { DB } from '../db/generated.js';
import {
  hashPassword,
  normalizeEmailAddress,
  passwordSchema,
} from './credentials.js';
import { countUsers, createUser, type AuthUser } from './user-repository.js';

export class AdminBootstrapConflictError extends Error {
  readonly code = 'ADMIN_BOOTSTRAP_CONFLICT';

  constructor() {
    super(
      'Den første administrator kan kun oprettes, når brugertabellen er tom.',
    );
    this.name = 'AdminBootstrapConflictError';
  }
}

export async function bootstrapFirstAdministrator(
  database: Kysely<DB>,
  credentials: { email: string; password: string },
  context: { userId?: string; now?: Date } = {},
): Promise<Omit<AuthUser, 'passwordHash'>> {
  const email = normalizeEmailAddress(credentials.email);
  const password = passwordSchema.parse(credentials.password);
  const passwordHash = await hashPassword(password);
  const now = context.now ?? new Date();

  return database.transaction().execute(async (transaction) => {
    if ((await countUsers(transaction)) !== 0) {
      throw new AdminBootstrapConflictError();
    }

    const user = await createUser(transaction, {
      id: context.userId ?? randomUUID(),
      email,
      passwordHash,
      role: 'admin',
      active: true,
      createdAt: now,
      updatedAt: now,
    });

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  });
}

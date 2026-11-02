import type { Kysely, Transaction } from 'kysely';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DB } from '../db/generated.js';
import {
  AdminBootstrapConflictError,
  bootstrapFirstAdministrator,
} from './bootstrap-admin.js';
import { normalizeEmailAddress, passwordSchema } from './credentials.js';
import type { AuthUser } from './user-repository.js';

const repositoryMocks = vi.hoisted(() => ({
  countUsers: vi.fn(),
  createUser: vi.fn(),
}));

vi.mock('./user-repository.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./user-repository.js')>()),
  countUsers: repositoryMocks.countUsers,
  createUser: repositoryMocks.createUser,
}));

const transaction = {} as Transaction<DB>;
const database = {
  transaction: () => ({
    execute: (callback: (value: Transaction<DB>) => unknown) =>
      callback(transaction),
  }),
} as Kysely<DB>;

describe('administrator bootstrap input', () => {
  beforeEach(() => {
    repositoryMocks.countUsers.mockReset();
    repositoryMocks.createUser.mockReset();
  });

  it('normalizes the administrator email', () => {
    expect(normalizeEmailAddress(' Admin@ProductSync.TEST ')).toBe(
      'admin@productsync.test',
    );
  });

  it('requires at least twelve password characters', () => {
    expect(passwordSchema.safeParse('short').success).toBe(false);
    expect(passwordSchema.safeParse('long-enough-1').success).toBe(true);
  });

  it('rejects passwords longer than the bounded input', () => {
    expect(passwordSchema.safeParse('x'.repeat(129)).success).toBe(false);
  });

  it('creates the first administrator without returning its password hash', async () => {
    repositoryMocks.countUsers.mockResolvedValue(0);
    repositoryMocks.createUser.mockImplementation(
      async (_database: Transaction<DB>, user: AuthUser) => user,
    );

    const result = await bootstrapFirstAdministrator(
      database,
      {
        email: ' Admin@ProductSync.TEST ',
        password: 'a-secure-test-password',
      },
      {
        userId: 'admin-1',
        now: new Date('2026-11-03T09:00:00.000Z'),
      },
    );

    expect(result).toEqual({
      id: 'admin-1',
      email: 'admin@productsync.test',
      role: 'admin',
      active: true,
      createdAt: new Date('2026-11-03T09:00:00.000Z'),
      updatedAt: new Date('2026-11-03T09:00:00.000Z'),
    });
    expect(repositoryMocks.createUser).toHaveBeenCalledWith(
      transaction,
      expect.objectContaining({
        email: 'admin@productsync.test',
        role: 'admin',
        active: true,
        passwordHash: expect.stringMatching(/^scrypt\$/),
      }),
    );
  });

  it('refuses bootstrap when any user already exists', async () => {
    repositoryMocks.countUsers.mockResolvedValue(1);

    await expect(
      bootstrapFirstAdministrator(database, {
        email: 'admin@productsync.test',
        password: 'a-secure-test-password',
      }),
    ).rejects.toBeInstanceOf(AdminBootstrapConflictError);
    expect(repositoryMocks.createUser).not.toHaveBeenCalled();
  });
});

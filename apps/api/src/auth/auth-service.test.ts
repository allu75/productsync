import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Kysely } from 'kysely';
import type { DB } from '../db/generated.js';
import { InvalidCredentialsError, loginWithPassword } from './auth-service.js';

const dependencyMocks = vi.hoisted(() => ({
  findUserByEmail: vi.fn(),
  saveNewSession: vi.fn(),
}));

vi.mock('./user-repository.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./user-repository.js')>()),
  findUserByEmail: dependencyMocks.findUserByEmail,
}));

vi.mock('./session-repository.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./session-repository.js')>()),
  saveNewSession: dependencyMocks.saveNewSession,
}));

const database = {} as Kysely<DB>;

describe('password login service', () => {
  beforeEach(() => {
    dependencyMocks.findUserByEmail.mockReset();
    dependencyMocks.saveNewSession.mockReset();
  });

  it('creates a session for valid active credentials', async () => {
    const { hashPassword } = await import('./credentials.js');
    dependencyMocks.findUserByEmail.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      passwordHash: await hashPassword('correct-test-password'),
      role: 'admin',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    dependencyMocks.saveNewSession.mockResolvedValue({
      session: { id: 'session-1' },
      token: 'opaque-token',
    });

    await expect(
      loginWithPassword(
        database,
        ' ADMIN@Example.com ',
        'correct-test-password',
      ),
    ).resolves.toEqual({
      user: {
        userId: 'admin-1',
        email: 'admin@example.com',
        role: 'admin',
      },
      token: 'opaque-token',
    });
  });

  it('returns the same error for a wrong password', async () => {
    const { hashPassword } = await import('./credentials.js');
    dependencyMocks.findUserByEmail.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      passwordHash: await hashPassword('correct-test-password'),
      role: 'admin',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      loginWithPassword(database, 'admin@example.com', 'wrong-password-value'),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(dependencyMocks.saveNewSession).not.toHaveBeenCalled();
  });

  it('returns the same error for an unknown email', async () => {
    dependencyMocks.findUserByEmail.mockResolvedValue(null);

    await expect(
      loginWithPassword(
        database,
        'unknown@example.com',
        'wrong-password-value',
      ),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(dependencyMocks.saveNewSession).not.toHaveBeenCalled();
  });

  it('refuses a disabled user even with the correct password', async () => {
    const { hashPassword } = await import('./credentials.js');
    dependencyMocks.findUserByEmail.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      passwordHash: await hashPassword('correct-test-password'),
      role: 'admin',
      active: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      loginWithPassword(database, 'admin@example.com', 'correct-test-password'),
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });
});

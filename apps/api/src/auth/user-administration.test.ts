import { describe, expect, it } from 'vitest';
import type { AuthenticatedUser } from './auth-service.js';
import {
  managedUserSchema,
  toManagedUser,
  UserAdministrationForbiddenError,
} from './user-administration.js';
import type { AuthUser } from './user-repository.js';

const admin: AuthenticatedUser = {
  userId: 'admin-1',
  email: 'admin@example.com',
  role: 'admin',
};

function user(): AuthUser {
  return {
    id: 'operator-1',
    email: 'operator@example.com',
    passwordHash: 'must-not-leak',
    role: 'operator',
    active: true,
    createdAt: new Date('2026-11-03T10:00:00.000Z'),
    updatedAt: new Date('2026-11-03T10:00:00.000Z'),
  };
}

describe('managed user contract', () => {
  it('returns safe user fields without the password hash', () => {
    expect(toManagedUser(user())).toEqual({
      userId: 'operator-1',
      email: 'operator@example.com',
      role: 'operator',
      active: true,
      createdAt: '2026-11-03T10:00:00.000Z',
      updatedAt: '2026-11-03T10:00:00.000Z',
    });
    expect(toManagedUser(user())).not.toHaveProperty('passwordHash');
  });

  it('rejects unknown roles in the public contract', () => {
    expect(
      managedUserSchema.safeParse({
        ...toManagedUser(user()),
        role: 'owner',
      }).success,
    ).toBe(false);
  });

  it('defines a stable forbidden error for role and self checks', () => {
    const error = new UserAdministrationForbiddenError();
    expect(error.code).toBe('USER_ADMINISTRATION_FORBIDDEN');
    expect(admin.role).toBe('admin');
  });
});

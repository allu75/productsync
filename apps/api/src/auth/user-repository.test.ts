import type { Selectable } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { Users } from '../db/generated.js';
import {
  decodeUserRow,
  encodeUserRow,
  StoredUserInvalidError,
  type AuthUser,
} from './user-repository.js';

function user(): AuthUser {
  return {
    id: 'user-1',
    email: 'admin@example.com',
    passwordHash: 'scrypt$test-value',
    role: 'admin',
    active: true,
    createdAt: new Date('2026-11-03T09:00:00.000Z'),
    updatedAt: new Date('2026-11-03T09:00:00.000Z'),
  };
}

describe('user repository codec', () => {
  it('round-trips a valid user', () => {
    const value = user();
    const encoded = encodeUserRow(value);

    expect(decodeUserRow(encoded as Selectable<Users>)).toEqual(value);
    expect(encoded.active).toBe(1);
  });

  it('normalizes email before persistence', () => {
    const encoded = encodeUserRow({
      ...user(),
      email: '  ADMIN@Example.COM ',
    });

    expect(encoded.email).toBe('admin@example.com');
  });

  it('rejects unknown stored roles', () => {
    const encoded = encodeUserRow(user());

    expect(() =>
      decodeUserRow({ ...encoded, role: 'owner' } as Selectable<Users>),
    ).toThrow(StoredUserInvalidError);
  });

  it('rejects invalid stored active values', () => {
    const encoded = encodeUserRow(user());

    expect(() =>
      decodeUserRow({ ...encoded, active: 2 } as Selectable<Users>),
    ).toThrow(StoredUserInvalidError);
  });
});
